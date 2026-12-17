/** Shown on AI screens when the app has no AI server address yet. */
import { colors } from './theme';
import { Note, Txt } from './ui';

export function AiNotConnected() {
  return (
    <Note title="AI is not connected yet">
      <Txt size={13} color={colors.muted}>
        This feature uses Claude through our own small server, which keeps the API key safe. To turn it on: get a Claude API
        key, start the server (server/README in the project) and put its address in the app&apos;s .env file. Step-by-step:
        docs/AI-SETUP.md.
      </Txt>
    </Note>
  );
}
