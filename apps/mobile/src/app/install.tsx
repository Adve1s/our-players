import { View } from 'react-native';
import { space } from '../tokens';
import { Page, PageTitle, Section, useGutter } from '../ui/page';
import { Txt } from '../ui/text';

const PLATFORMS = [
  {
    title: 'iPhone or iPad',
    steps: [
      'Open this site in Safari.',
      'Tap Share (the square with an arrow).',
      'Tap Add to Home Screen, then Add.',
    ],
  },
  {
    title: 'Android',
    steps: [
      'Open this site in Chrome.',
      'Tap ⋮ at the top right.',
      'Tap Add to home screen or Install app.',
    ],
  },
  {
    title: 'Computer',
    steps: [
      'In Chrome or Edge, click the install icon at the right of the address bar, or bookmark the page.',
    ],
  },
];

export default function Install() {
  const gutter = useGutter();
  return (
    <Page back title="Add to Home Screen" barTitle="Add to Home Screen">
      <PageTitle>Add to Home Screen</PageTitle>
      <View style={{ paddingHorizontal: gutter, gap: space.xl, maxWidth: 640 }}>
        {PLATFORMS.map((p) => (
          <Section key={p.title} title={p.title}>
            {p.steps.map((s, i) => (
              <View key={s} style={{ flexDirection: 'row', gap: space.sm }}>
                {/* A single step is no sequence, so it goes unnumbered. */}
                {p.steps.length > 1 ? (
                  <Txt v="strong" c="muted" style={{ minWidth: 18 }}>
                    {`${i + 1}.`}
                  </Txt>
                ) : null}
                <Txt style={{ flex: 1 }}>{s}</Txt>
              </View>
            ))}
          </Section>
        ))}
        <Txt v="small" c="muted">
          Your countries, favorites and hidden players are saved in this browser only. An app added
          to the home screen may start with the defaults: set them again there.
        </Txt>
      </View>
    </Page>
  );
}
