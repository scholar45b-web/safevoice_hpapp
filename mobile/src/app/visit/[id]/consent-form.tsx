import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Checkbox, FloatingNav, Screen, Subtitle, Title, useToast } from '@/components';
import { saveRow } from '@/db/repo';
import { CONSENT_FORM_PAGES, CONSENT_FORM_VERSION, isPlaceholderForm } from '@/lib/consentForm';
import { nowIso } from '@/lib/ids';
import { color, font, fs, radius, space } from '@/theme/tokens';

/**
 * The full consent form, one page at a time, for the client to read (or have read to them) and confirm.
 * Confirming saves a FORM consent for this visit with the form's version; photos and videos need it first.
 */
export default function ConsentForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const [page, setPage] = useState(0);
  const [read, setRead] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const last = page === CONSENT_FORM_PAGES.length - 1;
  const p = CONSENT_FORM_PAGES[page];

  const confirm = async () => {
    setSaving(true);
    try {
      await saveRow('consents', { visit_id: id, type: 'FORM', agreed: 1, agreed_at: nowIso(), form_version: CONSENT_FORM_VERSION });
      toast('Full consent form confirmed');
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={
        <View style={styles.nav}>
          <Button label="‹ Back" variant="secondary" onPress={() => setPage(page - 1)} disabled={page === 0} style={styles.half} />
          {last ? (
            <Button label="Client confirms" onPress={confirm} disabled={!read || !agreed} loading={saving} style={styles.half} />
          ) : (
            <Button label="Next ›" onPress={() => setPage(page + 1)} style={styles.half} />
          )}
        </View>
      }
    >
      <AppHeader action="Back" />
      <Title>Consent form</Title>
      <Subtitle>
        Page {page + 1} of {CONSENT_FORM_PAGES.length}. Let the client read it, or read it to them in their language.
      </Subtitle>
      {isPlaceholderForm && (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>Placeholder wording. Hope Place staff will replace this form.</Text>
        </View>
      )}
      <Text style={styles.heading}>{p.title}</Text>
      <Text style={styles.body}>{p.body}</Text>
      <View style={styles.dots} accessibilityLabel={`Page ${page + 1} of ${CONSENT_FORM_PAGES.length}`}>
        {CONSENT_FORM_PAGES.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
        ))}
      </View>
      {last && (
        <>
          <Checkbox checked={read} onChange={setRead} label={`The client has read all ${CONSENT_FORM_PAGES.length} pages, or I read them aloud.`} />
          <Checkbox checked={agreed} onChange={setAgreed} label="The client understands and agrees." />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', gap: space.sm },
  half: { flex: 1 },
  placeholder: { backgroundColor: color.bannerBg, borderRadius: radius.sm, padding: space.md, marginBottom: space.lg },
  placeholderText: { fontFamily: font.medium, fontSize: fs(13), color: color.bannerText },
  heading: { fontFamily: font.semibold, fontSize: fs(22), color: color.text, marginBottom: space.md },
  body: { fontFamily: font.regular, fontSize: fs(18), lineHeight: fs(28), color: color.text },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, marginVertical: space.xl },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.border },
  dotOn: { backgroundColor: color.primary },
});
