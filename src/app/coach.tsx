/**
 * Chat with the AI coach in your chosen personality. The coach knows your
 * goal, program, streak, strength levels, recent workouts and today's food,
 * remembers lasting facts about you (you can see and delete them), offers
 * quick replies, and can do a weekly review. Replies can be read out loud.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { aiConfigured, AiError, aiPost } from '@/ai/client';
import { coachContext } from '@/ai/context';
import { AiNotConnected } from '@/components/AiNotice';
import { confirm } from '@/components/dialogs';
import { colors, LINE } from '@/components/theme';
import { BackBar, Button, Chip, Field, Label, Loading, Tag, TextLink, Title, Txt } from '@/components/ui';
import { dayKey, getCoachChat, getCoachMemory, saveCoachChat, saveCoachMemory, type ChatMessage } from '@/db/repo';
import { COACH_STYLES, effectiveStyle } from '@/game/coach';
import { speak } from '@/state/coach';
import { useFoodDay } from '@/state/food';
import { useGameData } from '@/state/gameData';

interface ChatAnswer {
  reply: string;
  suggestions: string[];
  remember: string[];
  demo: boolean;
}

/** A chat message stamped with the current time. */
function message(role: ChatMessage['role'], content: string): ChatMessage {
  return { role, content, at: Date.now() };
}

const STARTERS = ['Give me my weekly review', 'What should I eat after training?', 'My knees hurt on squats. What can I change?', 'How do I break my bench plateau?'];

export default function CoachScreen() {
  const { data, error } = useGameData();
  const { entries } = useFoodDay(dayKey(data?.now ?? 0));
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [memory, setMemory] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [demo, setDemo] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    void getCoachChat().then(setMessages);
    void getCoachMemory().then(setMemory);
  }, []);

  if (!data || !messages) return <Loading error={error} />;
  const profile = data.profile;
  const style = effectiveStyle(profile?.coachStyle, profile?.adult);
  const styleLabel = COACH_STYLES.find((s) => s.value === style)?.label ?? 'Coach';

  const send = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || busy) return;
    const next = [...messages, message('user', trimmed)];
    setMessages(next);
    setSuggestions([]);
    setText('');
    setBusy(true);
    setProblem(null);
    try {
      const answer = await aiPost<ChatAnswer>('/chat', {
        style,
        adult: profile?.adult ?? false,
        name: profile?.heroName ?? 'Hero',
        context: coachContext(data, entries ?? []),
        memory,
        messages: next.slice(-20).map(({ role, content: c }) => ({ role, content: c })),
      });
      const withReply = [...next, message('assistant', answer.reply)];
      setMessages(withReply);
      setSuggestions(answer.suggestions ?? []);
      setDemo(answer.demo);
      await saveCoachChat(withReply);
      const fresh = (answer.remember ?? []).filter((f) => !memory.includes(f));
      if (fresh.length > 0) {
        const nextMemory = [...memory, ...fresh].slice(-30);
        setMemory(nextMemory);
        await saveCoachMemory(nextMemory);
      }
      if (profile?.coachVoice) speak(answer.reply, style);
    } catch (e) {
      setProblem(e instanceof AiError ? e.message : 'Something went wrong. Try again.');
      await saveCoachChat(next);
    } finally {
      setBusy(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  const forget = async (fact: string) => {
    const nextMemory = memory.filter((f) => f !== fact);
    setMemory(nextMemory);
    await saveCoachMemory(nextMemory);
  };

  const clearChat = () =>
    confirm({
      title: 'Clear the chat?',
      message: 'The messages are deleted. What the coach remembers about you stays.',
      confirmText: 'Clear',
      destructive: true,
      onConfirm: async () => {
        setMessages([]);
        setSuggestions([]);
        await saveCoachChat([]);
      },
    });

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: 18, gap: 4 }}>
          <BackBar onBack={() => router.back()} right={messages.length > 0 ? <TextLink label="Clear" onPress={clearChat} /> : undefined} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Label>{`Coach · ${styleLabel}`}</Label>
            {demo ? <Tag label="Demo" tone="outline" /> : null}
          </View>
          <Title size={28}>Ask your coach</Title>
          <Pressable accessibilityRole="button" onPress={() => setShowMemory(!showMemory)} hitSlop={6}>
            <Txt size={13} color={colors.muted} style={{ textDecorationLine: 'underline' }}>
              {`Coach remembers ${memory.length} ${memory.length === 1 ? 'thing' : 'things'} about you`}
            </Txt>
          </Pressable>
          {showMemory ? (
            <View style={styles.memory}>
              {memory.length === 0 ? (
                <Txt size={13} color={colors.muted}>
                  Nothing yet. Tell the coach about injuries, your schedule or food you don’t eat, and it remembers.
                </Txt>
              ) : (
                memory.map((fact) => (
                  <View key={fact} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Txt size={13} style={{ flex: 1 }}>{`• ${fact}`}</Txt>
                    <TextLink label="Forget" onPress={() => void forget(fact)} />
                  </View>
                ))
              )}
            </View>
          ) : null}
        </View>
        <ScrollView ref={scroll} contentContainerStyle={styles.list} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
          {!aiConfigured() ? <AiNotConnected /> : null}
          {messages.length === 0 ? (
            <View style={{ gap: 8 }}>
              <Txt color={colors.muted}>Ask anything about training, food or recovery. Try one of these:</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {STARTERS.map((s) => (
                  <Chip key={s} label={s} selected={false} onPress={() => void send(s)} />
                ))}
              </View>
            </View>
          ) : null}
          {messages.map((m, i) => (
            <View key={`${m.at}-${i}`} style={[styles.bubble, m.role === 'user' ? styles.mine : styles.theirs]}>
              <Txt size={15} color={m.role === 'user' ? colors.paper : colors.ink}>
                {m.content}
              </Txt>
            </View>
          ))}
          {busy ? (
            <Txt size={13} color={colors.muted}>
              Coach is typing…
            </Txt>
          ) : null}
          {problem ? (
            <Txt size={13} color={colors.red}>
              {problem}
            </Txt>
          ) : null}
          {!busy && suggestions.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {suggestions.map((s) => (
                <Chip key={s} label={s} selected={false} onPress={() => void send(s)} />
              ))}
            </View>
          ) : null}
          {!busy && messages.length > 0 && suggestions.length === 0 ? (
            <Chip label="Give me my weekly review" selected={false} onPress={() => void send('Give me my weekly review')} />
          ) : null}
        </ScrollView>
        <View style={styles.composer}>
          <Field
            value={text}
            onChangeText={setText}
            placeholder="Message your coach"
            style={{ flex: 1 }}
            onSubmitEditing={() => void send(text)}
            returnKeyType="send"
            accessibilityLabel="Message"
          />
          <Button label="Send" disabled={busy || text.trim() === ''} onPress={() => void send(text)} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 18, gap: 10 },
  memory: { gap: 6, padding: 10, borderWidth: LINE, borderColor: colors.hairline, backgroundColor: colors.card },
  bubble: { maxWidth: '86%', paddingHorizontal: 12, paddingVertical: 9 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.ink },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: LINE, borderColor: colors.ink },
  composer: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.hairline, alignItems: 'center' },
});
