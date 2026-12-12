// [2026-12-12] [13:18] - UX-IMPROVEMENT: Einzelne Statistik-Abschnitte ('Noch gar nicht beteiligt', Antwort-Optionen, 'Nur Kommentar') einzeln auf-/zuklappbar gemacht; beim Klick auf 'Kopieren' werden exakt nur die aufgeklappten Abschnitte in den Zwischenspeicher übernommen.
// [2026-12-12] [13:05] - UX-FEATURE: Button 'Kopieren' für WhatsApp-formatierte Rückmelde-Reports (inkl. Terminname, 'Noch gar nicht beteiligt' & Antwort-Optionen in der gewählten Sortierung) ergänzt.
// [2026-12-12] [12:58] - FEATURE: Rückmelde-Statistik für Admins ('manageMitglieder') in Termin-Umfragen – Zähler nach Aktiv/Jugend/Passiv, aufklappbare Detailansicht je Antwort-Option + 'Noch gar nicht beteiligt', Sortierung nach Name oder Rangliste sowie Direkt-Kontakt ('📞' & WhatsApp).
// src/features/Events/components/EventPollStatsPanel.tsx
import React, { useMemo, useState } from 'react';
import { Award, ArrowDownAZ, BarChart3, Check, ChevronDown, ChevronUp, Copy, MessageCircle, Phone, Users, X } from 'lucide-react';
import type { EventPollResponse, Helper, PollConfig } from '../../../core/types/models';
import { toWhatsappUrl } from '../../Shared/utils/textUtils';
import {
  compareHelpersByRank,
  getClubActivePeriods,
  getHelperRank
} from '../../Users/utils/rankingUtils';

type MemberCategoryKey = 'AKTIV' | 'JUGEND' | 'PASSIV';

interface EventPollStatsPanelProps {
  helpers: Helper[];
  responses: EventPollResponse[];
  pollConfig: PollConfig;
  eventTitle?: string;
}

const CATEGORY_META: {
  key: MemberCategoryKey;
  label: string;
  idleClass: string;
  activeClass: string;
}[] = [
  {
    key: 'AKTIV',
    label: 'Aktiv',
    idleClass: 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50',
    activeClass: 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
  },
  {
    key: 'JUGEND',
    label: 'Jugend',
    idleClass: 'bg-white text-purple-800 border-purple-200 hover:bg-purple-50',
    activeClass: 'bg-purple-600 text-white border-purple-700 shadow-xs'
  },
  {
    key: 'PASSIV',
    label: 'Passiv',
    idleClass: 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100',
    activeClass: 'bg-gray-700 text-white border-gray-800 shadow-xs'
  }
];

export const EventPollStatsPanel: React.FC<EventPollStatsPanelProps> = ({
  helpers,
  responses,
  pollConfig,
  eventTitle
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MemberCategoryKey | null>(null);
  const [sortMode, setSortMode] = useState<'name' | 'rank'>('name');
  const [copiedReport, setCopiedReport] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSectionCollapsed = (sectionKey: string) => {
    setCollapsedSections(prev => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  const activePeriods = useMemo(() => getClubActivePeriods(helpers), [helpers]);

  const responseByHelperId = useMemo(() => {
    const map = new Map<string, EventPollResponse>();
    responses.forEach(r => {
      const hasAnswer = (r.selectedOptionIds?.length ?? 0) > 0 || (r.comment || '').trim() !== '';
      if (hasAnswer) {
        map.set(r.helperId, r);
      }
    });
    return map;
  }, [responses]);

  const categoryStats = useMemo(() => {
    const buckets: Record<MemberCategoryKey, { total: Helper[]; responded: Helper[]; pending: Helper[] }> = {
      AKTIV: { total: [], responded: [], pending: [] },
      JUGEND: { total: [], responded: [], pending: [] },
      PASSIV: { total: [], responded: [], pending: [] }
    };

    helpers.forEach(h => {
      const status: MemberCategoryKey =
        h.memberStatus === 'PASSIV' ? 'PASSIV' : h.memberStatus === 'JUGEND' ? 'JUGEND' : 'AKTIV';
      buckets[status].total.push(h);
      if (responseByHelperId.has(h.id)) {
        buckets[status].responded.push(h);
      } else {
        buckets[status].pending.push(h);
      }
    });

    return buckets;
  }, [helpers, responseByHelperId]);

  const sortHelpersList = useMemo(() => {
    return (list: Helper[], category: MemberCategoryKey): Helper[] => {
      const copy = [...list];
      if (sortMode === 'rank') {
        const mode = category === 'JUGEND' ? 'YOUTH' : 'COMBINED';
        return copy.sort((a, b) => {
          const cmp = compareHelpersByRank(a, b, mode, activePeriods);
          if (cmp !== 0) return cmp;
          return (a.name || '').localeCompare(b.name || '', 'de');
        });
      }
      return copy.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de'));
    };
  }, [sortMode, activePeriods]);

  const detailData = useMemo(() => {
    if (!selectedCategory) return null;
    const bucket = categoryStats[selectedCategory];
    const pendingSorted = sortHelpersList(bucket.pending, selectedCategory);

    const optionGroups = (pollConfig.options || []).map(opt => {
      const matchingHelpers = bucket.responded.filter(h => {
        const resp = responseByHelperId.get(h.id);
        return resp?.selectedOptionIds?.includes(opt.id);
      });
      return {
        option: opt,
        entries: sortHelpersList(matchingHelpers, selectedCategory).map(h => ({
          helper: h,
          comment: responseByHelperId.get(h.id)?.comment
        }))
      };
    });

    const commentOnlyHelpers = bucket.responded.filter(h => {
      const resp = responseByHelperId.get(h.id);
      return (resp?.selectedOptionIds?.length ?? 0) === 0 && (resp?.comment || '').trim() !== '';
    });

    return {
      totalCount: bucket.total.length,
      respondedCount: bucket.responded.length,
      pendingSorted,
      optionGroups,
      commentOnlyEntries: sortHelpersList(commentOnlyHelpers, selectedCategory).map(h => ({
        helper: h,
        comment: responseByHelperId.get(h.id)?.comment
      }))
    };
  }, [selectedCategory, categoryStats, pollConfig.options, responseByHelperId, sortHelpersList]);

  const renderRankBadge = (h: Helper, category: MemberCategoryKey) => {
    if (sortMode !== 'rank') return null;
    const adultRank = category !== 'JUGEND' ? getHelperRank(h, 'ADULT', activePeriods.adultPeriod) : undefined;
    const youthRank = getHelperRank(h, 'YOUTH', activePeriods.youthPeriod);

    if (adultRank) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono font-bold text-[10px] shrink-0">
          {adultRank}
        </span>
      );
    }
    if (youthRank) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-mono font-bold text-[10px] shrink-0">
          {category === 'JUGEND' ? youthRank : `J ${youthRank}`}
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded bg-gray-50 text-gray-300 border border-gray-200 font-mono text-[10px] shrink-0">
        —
      </span>
    );
  };

  const renderContactActions = (h: Helper) => {
    const phone = h.telefon || h.telefonEltern || '';
    if (!phone) return null;
    const waUrl = toWhatsappUrl(phone);
    return (
      <div className="inline-flex items-center gap-1 shrink-0">
        <a
          href={`tel:${phone}`}
          className="text-blue-600 bg-blue-50 p-1 rounded-full hover:bg-blue-100 transition-colors"
          title={`${h.name} anrufen (${phone})`}
        >
          <Phone className="w-3 h-3" />
        </a>
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 bg-emerald-50 p-1 rounded-full hover:bg-emerald-100 transition-colors"
            title={`${h.name} per WhatsApp schreiben`}
          >
            <MessageCircle className="w-3 h-3" />
          </a>
        )}
      </div>
    );
  };

  const formatMemberLine = (h: Helper, category: MemberCategoryKey, comment?: string): string => {
    let rankPrefix = '';
    if (sortMode === 'rank') {
      const adultRank = category !== 'JUGEND' ? getHelperRank(h, 'ADULT', activePeriods.adultPeriod) : undefined;
      const youthRank = getHelperRank(h, 'YOUTH', activePeriods.youthPeriod);
      if (adultRank) rankPrefix = `${adultRank} `;
      else if (youthRank) rankPrefix = `${category === 'JUGEND' ? youthRank : `J ${youthRank}`} `;
    }
    const commentSuffix = comment?.trim() ? ` („${comment.trim()}“)` : '';
    return `• ${rankPrefix}${h.name}${commentSuffix}`;
  };

  const handleCopyReport = async () => {
    if (!selectedCategory || !detailData) return;
    const isPendingOpen = !collapsedSections['pending'];
    const openOptionGroups = detailData.optionGroups.filter(g => !collapsedSections[`opt:${g.option.id}`]);
    const isCommentOnlyOpen = detailData.commentOnlyEntries.length > 0 && !collapsedSections['commentOnly'];
    if (!isPendingOpen && openOptionGroups.length === 0 && !isCommentOnlyOpen) return;

    const catLabel = CATEGORY_META.find(c => c.key === selectedCategory)?.label || selectedCategory;
    const headerTitle = eventTitle?.trim() ? `${eventTitle.trim()} – ` : '';
    const lines: string[] = [
      `📊 *${headerTitle}${catLabel} (${detailData.respondedCount}/${detailData.totalCount} zurückgemeldet)*`
    ];

    if (isPendingOpen) {
      lines.push('');
      lines.push(`⏳ *Noch gar nicht beteiligt (${detailData.pendingSorted.length}):*`);
      if (detailData.pendingSorted.length === 0) {
        lines.push('• Alle haben bereits abgestimmt.');
      } else {
        detailData.pendingSorted.forEach(h => {
          lines.push(formatMemberLine(h, selectedCategory));
        });
      }
    }

    openOptionGroups.forEach(({ option, entries }) => {
      lines.push('');
      lines.push(`✅ *${option.text} (${entries.length}):*`);
      if (entries.length === 0) {
        lines.push('• Keine Meldung');
      } else {
        entries.forEach(({ helper, comment }) => {
          lines.push(formatMemberLine(helper, selectedCategory, comment));
        });
      }
    });

    if (isCommentOnlyOpen) {
      lines.push('');
      lines.push(`💬 *Nur Kommentar (${detailData.commentOnlyEntries.length}):*`);
      detailData.commentOnlyEntries.forEach(({ helper, comment }) => {
        lines.push(formatMemberLine(helper, selectedCategory, comment));
      });
    }

    const reportText = lines.join('\n');
    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      alert('Kopieren in die Zwischenablage fehlgeschlagen.');
    }
  };

  const hasCopyableSection = Boolean(
    detailData &&
      (!collapsedSections['pending'] ||
        detailData.optionGroups.some(g => !collapsedSections[`opt:${g.option.id}`]) ||
        (detailData.commentOnlyEntries.length > 0 && !collapsedSections['commentOnly']))
  );

  return (
    <div className="pt-3 border-t border-indigo-100/80 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-900/80">
          <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
          Rückmelde-Quote (Admin)
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_META.map(cat => {
            const bucket = categoryStats[cat.key];
            const isActive = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(prev => (prev === cat.key ? null : cat.key))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  isActive ? cat.activeClass : cat.idleClass
                }`}
                title={`Details für ${cat.label} anzeigen (${bucket.responded.length} von ${bucket.total.length} abgestimmt)`}
              >
                <span>{cat.label}</span>
                <span className="font-mono">
                  {bucket.responded.length}/{bucket.total.length}
                </span>
                {isActive ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3 opacity-70" />}
              </button>
            );
          })}
        </div>
      </div>

      {selectedCategory && detailData && (
        <div className="bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-xs">
          {/* DETAIL-KOPF MIT SORTIERUNG */}
          <div className="px-3 py-2 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                {CATEGORY_META.find(c => c.key === selectedCategory)?.label}:{' '}
                {detailData.respondedCount}/{detailData.totalCount} zurückgemeldet
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-indigo-200">
                <button
                  type="button"
                  onClick={() => setSortMode('name')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                    sortMode === 'name' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ArrowDownAZ className="w-3 h-3" />
                  <span>Name</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('rank')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                    sortMode === 'rank' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Award className="w-3 h-3" />
                  <span>Rangliste</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!hasCopyableSection}
                onClick={handleCopyReport}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  copiedReport
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-100/70'
                }`}
                title={
                  hasCopyableSection
                    ? 'Alle aktuell aufgeklappten Abschnitte für WhatsApp in die Zwischenablage kopieren'
                    : 'Mindestens einen Abschnitt aufklappen, um zu kopieren'
                }
              >
                {copiedReport ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                <span>{copiedReport ? 'Kopiert' : 'Kopieren'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="p-1 text-gray-400 hover:text-gray-700 hover:bg-white rounded transition-colors"
                title="Detailansicht schließen"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 space-y-3 max-h-80 overflow-y-auto text-xs">
            {/* 1. NOCH GAR NICHT BETEILIGT */}
            {(() => {
              const isOpen = !collapsedSections['pending'];
              return (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSectionCollapsed('pending')}
                    className="w-full px-2.5 py-1.5 bg-amber-100/70 hover:bg-amber-100 font-bold text-amber-950 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span>Noch gar nicht beteiligt</span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span className="font-mono px-1.5 py-0.5 rounded bg-white text-amber-900 text-[11px]">
                        {detailData.pendingSorted.length}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-amber-800" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-amber-800" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-amber-200/80">
                      {detailData.pendingSorted.length === 0 ? (
                        <div className="px-2.5 py-2 text-emerald-700 font-medium">
                          Alle Mitglieder dieser Kategorie haben bereits abgestimmt.
                        </div>
                      ) : (
                        <div className="divide-y divide-amber-100 bg-white">
                          {detailData.pendingSorted.map(h => (
                            <div key={h.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {renderRankBadge(h, selectedCategory)}
                                <span className="font-semibold text-gray-800 truncate">{h.name}</span>
                              </div>
                              {renderContactActions(h)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 2. ANTWORTEN EXAKT NACH DEN UMFRAGE-OPTIONEN */}
            {detailData.optionGroups.map(({ option, entries }) => {
              const secKey = `opt:${option.id}`;
              const isOpen = !collapsedSections[secKey];
              return (
                <div key={option.id} className="rounded-lg border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSectionCollapsed(secKey)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-800 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                  >
                    <span className="truncate">{option.text}</span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span className="font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px]">
                        {entries.length}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-gray-200">
                      {entries.length === 0 ? (
                        <div className="px-2.5 py-2 text-gray-400 italic bg-white">Keine Meldung in dieser Kategorie.</div>
                      ) : (
                        <div className="divide-y divide-gray-100 bg-white">
                          {entries.map(({ helper, comment }) => (
                            <div key={helper.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {renderRankBadge(helper, selectedCategory)}
                                  <span className="font-semibold text-gray-800 truncate">{helper.name}</span>
                                </div>
                                {comment && (
                                  <div className="text-[11px] text-gray-500 italic truncate mt-0.5">„{comment}“</div>
                                )}
                              </div>
                              {renderContactActions(helper)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* 3. FALLBACK: NUR KOMMENTAR OHNE OPTION */}
            {detailData.commentOnlyEntries.length > 0 && (() => {
              const isOpen = !collapsedSections['commentOnly'];
              return (
                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSectionCollapsed('commentOnly')}
                    className="w-full px-2.5 py-1.5 bg-gray-50 hover:bg-gray-100 font-bold text-gray-800 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                  >
                    <span>Nur Kommentar (ohne Auswahl)</span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span className="font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[11px]">
                        {detailData.commentOnlyEntries.length}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="divide-y divide-gray-100 bg-white border-t border-gray-200">
                      {detailData.commentOnlyEntries.map(({ helper, comment }) => (
                        <div key={helper.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {renderRankBadge(helper, selectedCategory)}
                              <span className="font-semibold text-gray-800 truncate">{helper.name}</span>
                            </div>
                            {comment && (
                              <div className="text-[11px] text-gray-500 italic truncate mt-0.5">„{comment}“</div>
                            )}
                          </div>
                          {renderContactActions(helper)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
// --- END OF FILE ---