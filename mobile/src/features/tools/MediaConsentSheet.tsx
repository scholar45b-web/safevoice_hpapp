import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Checkbox, Helper, Sheet } from '@/components';
import { color, font, fs, radius, space } from '@/theme/tokens';
import type { InboxConsent } from './inbox';

/** Opens with the first photo or video on the Tools page: the client's yes, asked once, before the camera opens. */
export function MediaConsentSheet({
  visible,
  want,
  consent,
  onAgree,
  onClose,
}: {
  visible: boolean;
  want: 'photos' | 'videos';
  consent: InboxConsent;
  onAgree: (c: Pick<InboxConsent, 'photos' | 'videos' | 'blurFaces'>) => void;
  onClose: () => void;
}) {
  const [photos, setPhotos] = useState(consent.photos);
  const [videos, setVideos] = useState(consent.videos);
  const [blur, setBlur] = useState(consent.blurFaces);
  useEffect(() => {
    if (!visible) return;
    setPhotos(consent.photos || want === 'photos');
    setVideos(consent.videos || want === 'videos');
    setBlur(consent.blurFaces);
  }, [visible]);
  const ok = want === 'photos' ? photos : videos;
  return (
    <Sheet visible={visible} title="Photo and video consent" onClose={onClose} scroll>
      <View style={styles.gap}>
        <View style={styles.script}>
          <Text style={styles.scriptText}>
            “May I take photos or a short video of your home for your file? Only Hope Place staff will see them. If you like, I can blur faces.”
          </Text>
        </View>
        <Checkbox checked={photos} onChange={setPhotos} label="The client agrees to photos." />
        <Checkbox checked={videos} onChange={setVideos} label="The client agrees to a video." />
        <Checkbox checked={blur} onChange={setBlur} label="Blur faces (client asked, or a child is in the picture)." />
        <Button label="Client agrees, open the camera" submit disabled={!ok} onPress={() => onAgree({ photos, videos, blurFaces: blur })} />
        {!ok && <Helper>{`Tick that the client agrees to ${want} to go on.`}</Helper>}
        <Button label="Client says no" variant="secondary" onPress={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space.md, paddingBottom: space.sm },
  script: { backgroundColor: color.toolCard, borderRadius: radius.sm, padding: space.lg },
  scriptText: { fontFamily: font.story, fontSize: fs(17), lineHeight: fs(25), color: color.toolCardText },
});
