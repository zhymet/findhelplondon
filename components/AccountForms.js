import { useState } from 'react';
import { View, Text, TextInput } from 'react-native';

import Button from './Button.js';
import style, { palette } from '../style.js';

export const inputStyle = {
    borderWidth: 2, borderColor: palette.border, borderRadius: 12,
    padding: 10, fontSize: 18, color: palette.text, backgroundColor: palette.surface, marginVertical: 6,
};

export const ErrorText = ({ text }) => text
    ? <Text accessibilityRole="alert" style={[style.notice, { color: palette.danger }]}>{text}</Text>
    : null;

// Runs an async action, tracking busy state and the error message.
export function useAction() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [failure, setFailure] = useState(null);
    const run = async (action) => {
        setBusy(true);
        setError('');
        setFailure(null);
        try {
            return await action();
        } catch (e) {
            setError(e?.message || 'Something went wrong. Please try again.');
            setFailure(e);
            return undefined;
        } finally {
            setBusy(false);
        }
    };
    return { busy, error, failure, setError, run };
}

export const EmailInput = ({ value, onChange }) =>
    <TextInput style={inputStyle} value={value} onChangeText={onChange} autoCapitalize="none"
        keyboardType="email-address" autoComplete="email" accessibilityLabel="Email" />;

export const PasswordInput = ({ value, onChange, isNew }) =>
    <TextInput style={inputStyle} value={value} onChangeText={onChange} secureTextEntry
        autoComplete={isNew ? 'password-new' : 'password'} accessibilityLabel="Password" />;

// Email + password sign-in.
export function SignInForm({ title, intro, initialEmail = '', signIn, switchText, onSwitch, onNeedsCode, home }) {
    const [email, setEmail] = useState(initialEmail);
    const [password, setPassword] = useState('');
    const { busy, error, failure, run } = useAction();

    return (
        <View>
            <Text style={style.title}>{title}</Text>
            {intro ? <Text style={style.small}>{intro}</Text> : null}
            <Text style={style.subtitle}>Email</Text>
            <EmailInput value={email} onChange={setEmail} />
            <Text style={style.subtitle}>Password</Text>
            <PasswordInput value={password} onChange={setPassword} />
            <ErrorText text={error} />
            {failure?.notConfirmed && onNeedsCode &&
                <Button primary text="Enter my code" onPress={() => onNeedsCode(email.trim())} />}
            <Button primary={!failure?.notConfirmed} text={busy ? 'Signing in…' : 'Sign in'}
                disabled={!email.trim() || !password || busy}
                onPress={() => run(() => signIn({ email, password }))} />
            {onSwitch && <Button text={switchText} onPress={onSwitch} />}
            {home && <Text style={style.link} onPress={home}>Home</Text>}
        </View>
    );
}

// Shown after sign-up: type the code from the email to confirm and sign in.
export function CheckEmail({ email, resend, verifyCode, goToSignIn, home }) {
    const [code, setCode] = useState('');
    const [sent, setSent] = useState(false);
    const { busy, error, run } = useAction();
    const digits = code.replace(/\D/g, '');

    return (
        <View>
            <Text style={style.title}>Enter your code</Text>
            <Text style={style.body}>
                We emailed a code to {email}. Type it here to confirm your email and sign in.
            </Text>
            <TextInput style={[inputStyle, { fontSize: 26, letterSpacing: 6, textAlign: 'center' }]}
                value={code} onChangeText={v => setCode(v.replace(/\D/g, '').slice(0, 10))}
                keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode"
                placeholder="Code" accessibilityLabel="Code from the email" maxLength={10} />
            <ErrorText text={error} />
            <Button primary text={busy ? 'Checking…' : 'Confirm'} disabled={digits.length < 6 || busy}
                onPress={() => run(() => verifyCode(email, digits))} />
            <Text style={style.small}>
                Can't find it? Check your spam folder. Codes expire after a while, so ask for a new one if it doesn't work.
            </Text>
            {sent && !error && <Text style={style.small}>New code sent. It can take a minute to arrive.</Text>}
            <Button text="Send me a new code" disabled={busy}
                onPress={() => run(async () => { await resend(email); setCode(''); setSent(true); })} />
            <Button text="Already confirmed? Sign in" onPress={goToSignIn} />
            {home && <Text style={style.link} onPress={home}>Home</Text>}
        </View>
    );
}

// Signed in, but this account can't use this screen yet (pending, declined,
// or a different kind of account).
export function AccountNotice({ title, message, email, refresh, signOut, home }) {
    const { busy, error, run } = useAction();
    return (
        <View>
            <Text style={style.title}>{title}</Text>
            {email ? <Text style={style.small}>Signed in as {email}</Text> : null}
            <Text style={style.notice}>{message}</Text>
            <ErrorText text={error} />
            {refresh && <Button text={busy ? 'Checking…' : 'Check again'} disabled={busy} onPress={() => run(refresh)} />}
            <Button text="Sign out" disabled={busy} onPress={() => run(signOut)} />
            {home && <Text style={style.link} onPress={home}>Home</Text>}
        </View>
    );
}
