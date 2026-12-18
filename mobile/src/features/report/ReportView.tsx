import { StyleSheet, Text, View } from 'react-native';
import type { ReportWithClient } from '@/db/types';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { dmy } from './reportDraft';

const SECTIONS: [keyof ReportWithClient, string][] = [
  ['background', 'Background'],
  ['wishes_feelings', "Client's Wishes & Feelings"],
  ['facts_observations', 'Facts & Observations'],
  ['analysis', 'Analysis'],
];

/** The Social Work Report in Hope Place's layout: header bullets, four numbered parts, then next steps. */
export function ReportView({ report }: { report: ReportWithClient }) {
  const steps = (report.next_steps ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
  const header: [string, string][] = [
    ['Client / Case ID', `${report.client_name}${report.client_no ? ` (Case #${report.client_no})` : ''}`],
    ['Date of Report', dmy(report.report_date)],
    ['Worker & Agency', report.worker_agency ?? report.staff_name ?? ''],
    ['Purpose & Sources', report.purpose_sources ?? ''],
  ];
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Social Work Report</Text>
      {header.map(([k, v]) => (
        <Text key={k} style={styles.line}>
          <Text style={styles.bold}>{`• ${k}: `}</Text>
          {v}
        </Text>
      ))}
      {SECTIONS.map(([key, label], i) => (
        <Text key={label} style={styles.line}>
          <Text style={styles.bold}>{`${i + 1}. ${label}: `}</Text>
          {(report[key] as string | null) || 'Not discussed.'}
        </Text>
      ))}
      <Text style={[styles.line, styles.bold]}>5. Recommendations & Next Steps:</Text>
      {steps.map((s, i) => (
        <Text key={i} style={[styles.line, styles.indent]}>{`• ${s}`}</Text>
      ))}
      {!!report.review_date && <Text style={[styles.line, styles.indent]}>{`• Review progress on ${dmy(report.review_date)}`}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm },
  title: { fontFamily: font.semibold, fontSize: fs(18), color: color.text, marginBottom: space.xs },
  line: { fontFamily: font.regular, fontSize: fs(15), lineHeight: fs(22), color: color.text },
  bold: { fontFamily: font.semibold },
  indent: { paddingLeft: space.lg },
});
