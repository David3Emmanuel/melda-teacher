// The lesson library - the CREATE layer's home. Lists every lesson for the class
// (GET /classes/:id/lessons), its status, and how many MELDA adaptations it has
// grown. "New" opens the AI-assisted draft flow; tapping a lesson opens it for
// editing and adapting.

import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../../src/api/client';
import { useApi } from '../../../src/api/useApi';
import { plainText } from '../../../src/plainText';
import { useSession } from '../../../src/state/store';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  LessonCover,
  Loading,
  Row,
  Screen,
  Txt,
} from 'melda-shared/ui/components';
import { color, sp } from 'melda-shared/ui/tokens';

export default function LessonsLibrary() {
  const router = useRouter();
  const classId = useSession((s) => s.currentClass?.id) ?? '';
  const { data: lessons, loading, error, reload } = useApi(() => api.lessons(classId));

  const right = (
    <Button
      title="New"
      icon="plus"
      size="sm"
      onPress={() => router.push('/(teacher)/lessons/new')}
    />
  );

  return (
    <Screen title="Lessons" subtitle="Lessons you have written" right={right} onRefresh={reload}>
      {loading && !lessons ? <Loading /> : null}

      {error && !lessons ? (
        <ErrorState title="Could not load lessons" message={error} onRetry={reload} />
      ) : null}
      {error && lessons ? (
        <Txt variant="small" c={color.warnInk}>
          Couldn't refresh. Showing the last lessons loaded.
        </Txt>
      ) : null}

      {lessons && lessons.length === 0 ? (
        <EmptyState
          title="No lessons yet"
          body="Draft one with MELDA to start your unit."
          art="book"
        />
      ) : null}

      {(lessons ?? []).map((l) => (
        <Card
          key={l.id}
          onPress={() => router.push(`/(teacher)/lessons/${l.id}`)}
          style={{ flexDirection: 'row', padding: 0, overflow: 'hidden' }}
        >
          <LessonCover seed={l.id} style={{ width: 104, height: '100%' }} />
          <View style={{ flex: 1, padding: sp.lg }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge
                label={l.status === 'published' ? 'Published' : 'Draft'}
                tone={l.status === 'published' ? 'ok' : 'warn'}
                dot
              />
              {l.adaptations.length ? (
                <Row gap={sp.xs}>
                  <Icon name="sparkle" size={12} color={color.accentInk} />
                  <Txt variant="tiny" c={color.accentInk}>
                    {l.adaptations.length} adaptation{l.adaptations.length > 1 ? 's' : ''}
                  </Txt>
                </Row>
              ) : null}
            </Row>
            <Txt variant="h3" style={{ marginTop: sp.sm }}>
              {l.title}
            </Txt>
            <Txt variant="small" c={color.inkMuted} numberOfLines={2} style={{ marginTop: 2 }}>
              {plainText(l.summary)}
            </Txt>
            <Txt variant="tiny" c={color.inkMuted} style={{ marginTop: sp.sm }}>
              {l.sections.length} sections
            </Txt>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
