// Adapt a section: the teacher picks a mode (simpler, worked example, visual...)
// and MELDA re-casts the section for the students who did not get it (POST
// /ai/adapt-section). The text is editable always - the teacher can write their
// own explanation from scratch, or draft it with MELDA and then edit. Saving
// posts (POST /lessons/:id/adaptations) and the server UPSERTS per
// lesson+section+mode, so re-saving never stacks duplicates.

import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { AdaptationMode } from 'melda-shared';
import { api } from '../../../../src/api/client';
import { useApi } from '../../../../src/api/useApi';
import { Preview } from '../../../../src/components/Preview';
import { useUnsavedGuard } from '../../../../src/hooks/useUnsavedGuard';
import { useSession } from '../../../../src/state/store';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  Input,
  Loading,
  RichText,
  Row,
  Screen,
  SectionTitle,
  Txt,
} from 'melda-shared/ui/components';
import { adaptationLabel, color, sp, weight } from 'melda-shared/ui/tokens';

const MODES: AdaptationMode[] = [
  'simpler',
  'detailed',
  'example',
  'visual',
  'practice',
  'reexplain',
  'custom',
];

export default function AdaptSection() {
  const { lessonId, sectionId, conceptId } = useLocalSearchParams<{
    lessonId: string;
    sectionId: string;
    conceptId: string;
  }>();
  const router = useRouter();
  const classId = useSession((s) => s.currentClass?.id) ?? '';
  const { data, loading, error, reload } = useApi(async () => {
    const [lesson, insights] = await Promise.all([api.lesson(lessonId), api.insights(classId)]);
    return {
      lesson,
      section: lesson.sections.find((s) => s.id === sectionId) ?? null,
      insight: insights.concepts.find((c) => c.conceptId === conceptId) ?? null,
    };
  });

  const [mode, setMode] = useState<AdaptationMode>('simpler');
  // One draft per mode, so trying another style never discards what was written.
  // A mode with no draft shows its saved adaptation, if there is one.
  const [drafts, setDrafts] = useState<Partial<Record<AdaptationMode, string>>>({});
  // MELDA's last untouched text per mode: replacing that needs no second tap.
  const [generated, setGenerated] = useState<Partial<Record<AdaptationMode, string>>>({});
  const [armed, setArmed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [customInstruction, setCustomInstruction] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const savedBody = (m: AdaptationMode) =>
    data?.lesson.adaptations.find((a) => a.sectionId === sectionId && a.mode === m)?.body ?? '';
  const isUnsaved = (m: AdaptationMode) => {
    const draft = drafts[m];
    return draft !== undefined && draft.trim() !== '' && draft.trim() !== savedBody(m).trim();
  };
  const body = drafts[mode] ?? savedBody(mode);
  const setBody = (text: string) => {
    setDrafts((d) => ({ ...d, [mode]: text }));
    setArmed(false);
    setNotice(null);
  };
  useUnsavedGuard(MODES.some(isUnsaved) && !saving);

  if (loading && !data) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Adapt' }} />
        <Loading />
      </Screen>
    );
  }

  if (!data || !data.section) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Adapt' }} />
        <ErrorState
          title="Could not load this section"
          message={error ?? undefined}
          onRetry={reload}
        />
      </Screen>
    );
  }

  const { lesson, section, insight } = data;
  const conceptName = insight?.name ?? lesson.title;
  const strugglePct = insight?.strugglePct;
  // Previous explanations for this section, so the AI varies rather than repeats.
  const priorBodies = lesson.adaptations
    .filter((a) => a.sectionId === section.id)
    .map((a) => a.body);

  const generate = async () => {
    // Regenerating over the teacher's own words takes a second, deliberate tap.
    if (isUnsaved(mode) && body !== generated[mode] && !armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    setNotice(null);
    setGenerating(true);
    setFailure(null);
    try {
      const res = await api.adaptSection({
        conceptName,
        sectionTitle: section.title,
        originalBody: section.body,
        mode,
        customInstruction: mode === 'custom' ? customInstruction || undefined : undefined,
        strugglePct,
        priorAdaptations: priorBodies,
      });
      setDrafts((d) => ({ ...d, [mode]: res.body }));
      setGenerated((g) => ({ ...g, [mode]: res.body }));
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Could not generate the adaptation.');
    } finally {
      setGenerating(false);
    }
  };

  const save = async () => {
    if (!body.trim()) return;
    setSaving(true);
    setFailure(null);
    try {
      await api.createAdaptation(lesson.id, {
        sectionId: section.id,
        conceptId: conceptId ?? section.conceptId,
        mode,
        body: body.trim(),
      });
      const others = MODES.filter((m) => m !== mode && isUnsaved(m));
      if (others.length === 0) {
        router.replace(`/(teacher)/lessons/${lesson.id}`);
        return;
      }
      // Leaving now would drop the drafts in other styles, so stay and say so.
      await reload();
      setDrafts((d) => ({ ...d, [mode]: undefined }));
      setSaving(false);
      setNotice(`Saved. Still unsaved: ${others.map((m) => adaptationLabel[m]).join(', ')}.`);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Could not save the adaptation.');
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Adapt section' }} />
      {error ? (
        <Txt variant="small" c={color.warnInk}>
          Couldn&apos;t refresh. Showing the last version loaded.
        </Txt>
      ) : null}

      <Card>
        <Badge label={conceptName} tone="accent" />
        <Txt variant="h3" style={{ marginTop: sp.sm }}>
          {section.title}
        </Txt>
        <RichText style={{ marginTop: sp.xs }}>{section.body}</RichText>
        {strugglePct ? (
          <Txt variant="tiny" c={color.struggleInk} style={{ marginTop: sp.sm }}>
            {strugglePct}% of the class struggled here
          </Txt>
        ) : null}
      </Card>

      <View>
        <SectionTitle title="How should MELDA re-cast it?" />
        <Row wrap gap={sp.sm}>
          {MODES.map((m) => (
            <Button
              key={m}
              title={m === 'custom' ? 'My own way' : adaptationLabel[m]}
              size="sm"
              variant={m === mode ? 'primary' : 'secondary'}
              onPress={() => {
                setMode(m);
                setArmed(false);
              }}
            />
          ))}
        </Row>
      </View>

      {mode === 'custom' ? (
        <Card style={{ backgroundColor: color.accentSoft, borderColor: color.accentSoft }}>
          <Txt variant="tiny" c={color.accentInk} w={weight.bold}>
            Tell MELDA how to re-explain it
          </Txt>
          <Input
            value={customInstruction}
            onChangeText={setCustomInstruction}
            multiline
            placeholder="e.g. use a basketball pass as the analogy for electron transfer"
            style={{ marginTop: sp.xs }}
          />
        </Card>
      ) : null}

      <Button
        title={armed ? 'Replace my text' : body ? 'Regenerate with MELDA' : 'Generate with MELDA'}
        icon="sparkle"
        variant={body ? 'secondary' : 'primary'}
        loading={generating}
        onPress={generate}
        disabled={mode === 'custom' && !customInstruction.trim()}
      />

      <Card style={{ backgroundColor: color.accentSoft, borderColor: color.accentSoft }}>
        <Row gap={sp.xs}>
          <Icon name="sparkle" size={12} color={color.accentInk} />
          <Txt variant="tiny" c={color.accentInk} w={weight.bold}>
            {adaptationLabel[mode]}
          </Txt>
        </Row>
        <Input
          value={body}
          onChangeText={setBody}
          multiline
          placeholder="Write the explanation yourself, or draft it with MELDA and then edit."
          style={{ marginTop: sp.xs }}
        />
        <Preview>{body}</Preview>
      </Card>

      {notice ? (
        <Txt variant="small" c={color.okInk}>
          {notice}
        </Txt>
      ) : null}
      {failure ? (
        <Txt variant="small" c={color.struggle}>
          {failure}
        </Txt>
      ) : null}

      <Button
        title={lesson.status === 'published' ? 'Save and show students' : 'Save to lesson'}
        icon="check"
        loading={saving}
        disabled={!body.trim()}
        onPress={save}
      />
    </Screen>
  );
}
