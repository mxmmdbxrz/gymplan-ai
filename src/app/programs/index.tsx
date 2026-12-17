/** The program library: ready-made plans for the gym, home, travel, cardio and more. */
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Icon } from '@/components/icons';
import { colors } from '@/components/theme';
import { BackBar, Chip, Header, Label, List, ListRow, Loading, Screen, Tag, Txt } from '@/components/ui';
import { PROGRAM_CATEGORIES, PROGRAMS, recommendPrograms, type Program, type ProgramCategory } from '@/game/programs';
import { useGameData } from '@/state/gameData';

const LEVEL: Record<Program['level'], string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

function ProgramRow({ program, last, current }: { program: Program; last: boolean; current: boolean }) {
  return (
    <ListRow
      last={last}
      onPress={() => router.push({ pathname: '/programs/[id]', params: { id: program.id } })}
      accessibilityLabel={`${program.name}, ${program.daysPerWeek} days a week`}
    >
      <View style={{ flex: 1, gap: 2, paddingVertical: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt size={15} weight="bold" style={{ flexShrink: 1 }}>
            {program.name}
          </Txt>
          {current ? <Tag label="Current" tone="ink" /> : null}
        </View>
        <Txt size={12} color={colors.muted}>
          {`${program.daysPerWeek} days · ${program.minutes} min · ${LEVEL[program.level]}`}
        </Txt>
        <Txt size={13} numberOfLines={2}>
          {program.summary}
        </Txt>
      </View>
      <Icon name="chevron" size={18} strokeWidth={2} />
    </ListRow>
  );
}

export default function ProgramsScreen() {
  const { data, error } = useGameData();
  const [category, setCategory] = useState<ProgramCategory | 'all'>('all');
  if (!data) return <Loading error={error} />;
  const p = data.profile;
  const currentId = p?.programId ?? null;
  const recommended = p
    ? recommendPrograms(
        {
          goal: p.goal,
          experience: p.experience,
          daysPerWeek: p.daysPerWeek,
          sessionMinutes: p.sessionMinutes,
          equipment: p.equipment,
          kit: p.kit,
          focus: p.focus,
        },
        3,
      )
    : [];
  const shown = category === 'all' ? PROGRAMS : PROGRAMS.filter((x) => x.category === category);

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="Programs" subtitle={`${PROGRAMS.length} ready-made plans. Pick one and it becomes your weekly campaign.`} />

      {recommended.length > 0 && category === 'all' ? (
        <View style={{ gap: 8 }}>
          <Label>Best for you</Label>
          <List>
            {recommended.map((program, i) => (
              <ProgramRow key={program.id} program={program} last={i === recommended.length - 1} current={program.id === currentId} />
            ))}
          </List>
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
        <Chip label="All" selected={category === 'all'} onPress={() => setCategory('all')} />
        {PROGRAM_CATEGORIES.map((c) => (
          <Chip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
        ))}
      </ScrollView>
      {category !== 'all' ? (
        <Txt size={13} color={colors.muted}>
          {PROGRAM_CATEGORIES.find((c) => c.value === category)?.detail}
        </Txt>
      ) : null}

      <List>
        {shown.map((program, i) => (
          <ProgramRow key={program.id} program={program} last={i === shown.length - 1} current={program.id === currentId} />
        ))}
      </List>

      <List>
        <ListRow last onPress={() => router.push('/campaign')} accessibilityLabel="Build a plan from my answers">
          <View style={{ flex: 1, paddingVertical: 4 }}>
            <Txt size={15} weight="bold">
              Build a plan from my answers
            </Txt>
            <Txt size={13} color={colors.muted}>
              Answer the training questions again and get a plan made just for you.
            </Txt>
          </View>
          <Icon name="chevron" size={18} strokeWidth={2} />
        </ListRow>
      </List>
    </Screen>
  );
}
