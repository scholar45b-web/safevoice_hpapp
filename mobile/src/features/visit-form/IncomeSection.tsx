import { StyleSheet, View } from 'react-native';
import { ChipSelect, Helper, SectionHeader, TextField } from '@/components';
import { INCOME_SOURCES } from '@/lib/sop';
import { space } from '@/theme/tokens';
import { perCapita, sectionProgress, type SetField, type VisitFormValues } from './form';

/** Section 3. Financial / household income. */
export function IncomeSection({ form, set }: { form: VisitFormValues; set: SetField }) {
  const toggle = (s: string) =>
    set('income_sources', form.income_sources.includes(s) ? form.income_sources.filter((x) => x !== s) : [...form.income_sources, s]);
  const pc = perCapita(form);
  return (
    <>
      <SectionHeader index={3} title="Financial / Household Income" hint="Monthly amounts in RM." status={sectionProgress(form).income} />
      <View style={styles.row}>
        <TextField label="Adults" value={form.adults} onChangeText={(t) => set('adults', t)} keyboardType="number-pad" containerStyle={styles.flex} />
        <TextField label="Children" value={form.children} onChangeText={(t) => set('children', t)} keyboardType="number-pad" containerStyle={styles.flex} />
      </View>
      <View style={styles.row}>
        <TextField label="Household income (RM)" value={form.household_income} onChangeText={(t) => set('household_income', t)} keyboardType="decimal-pad" containerStyle={styles.flex} />
        <TextField label="Monthly expenses (RM)" value={form.monthly_expenses} onChangeText={(t) => set('monthly_expenses', t)} keyboardType="decimal-pad" containerStyle={styles.flex} />
      </View>
      {pc != null && <Helper style={{ marginTop: -space.sm, marginBottom: space.md }}>About RM {pc} per person per month.</Helper>}
      <Helper style={{ marginBottom: space.sm }}>Where the money comes from (pick all that apply)</Helper>
      <ChipSelect options={INCOME_SOURCES} value={form.income_sources as (typeof INCOME_SOURCES)[number][]} onChange={toggle} />
    </>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.md }, flex: { flex: 1 } });
