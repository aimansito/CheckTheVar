"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { DifficultyLevel } from "@checkthevar/shared";
import { DifficultyPicker } from "@/components/game/DifficultyPicker";
import { useI18n } from "@/components/i18n/I18nProvider";
import { requestPasswordReset, resendConfirmation, signIn, signInWithProvider, signUp, updatePassword } from "@/lib/auth-actions";
import { fmt } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/es";

const input =
  "mt-1.5 block w-full rounded-xl border border-line bg-bg px-4 py-3 text-base outline-none transition focus:border-var";

/**
 * Los formularios reciben del servidor códigos ("bad_credentials") o mensajes de validación de zod
 * (en español): aquí se traducen al idioma de la página.
 */
export function translateMessage(t: Dictionary, m: string | undefined, vars?: Record<string, string>): string | undefined {
  if (!m) return undefined;
  const text = t.auth.msg[m] ?? t.leagues.errors[m] ?? (m === "level_saved" ? t.leagues.levelSaved : undefined) ?? t.validation[m] ?? m;
  return vars ? fmt(text, vars) : text;
}

/** Campo oculto con el idioma: las acciones lo usan para redirigir a la página en ese idioma. */
export function LangInput() {
  const { lang } = useI18n();
  return <input type="hidden" name="lang" value={lang} />;
}

export function Field({
  label,
  name,
  type = "text",
  error,
  defaultValue,
  autoComplete,
  hint,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  error?: string;
  defaultValue?: string;
  autoComplete?: string;
  hint?: string;
  placeholder?: string;
}) {
  const { t } = useI18n();
  const message = translateMessage(t, error);
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        className={`${input} ${error ? "border-ko" : ""}`}
      />
      {message ? (
        <span className="mt-1 block text-xs text-ko">{message}</span>
      ) : (
        hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>
      )}
    </label>
  );
}

export function Alerts({ state }: { state: { error?: string; info?: string; vars?: Record<string, string> } }) {
  const { t } = useI18n();
  // Variable de nivel: llega como slug ("estrella") y se muestra con su nombre en este idioma.
  const level = state.vars?.level as DifficultyLevel | undefined;
  const finalVars = level && level in t.levels ? { ...state.vars, name: t.levels[level].name } : state.vars;
  return (
    <>
      {state.error && <p className="rounded-xl border border-ko bg-ko-bg px-4 py-3 text-sm">{translateMessage(t, state.error, finalVars)}</p>}
      {state.info && <p className="rounded-xl border border-var bg-ok-bg px-4 py-3 text-sm">{translateMessage(t, state.info, finalVars)}</p>}
    </>
  );
}

const submit = "w-full rounded-xl bg-var py-3.5 font-bold text-bg transition hover:brightness-110 disabled:opacity-60";

/** Botones de Google / Apple. Solo se muestran los proveedores configurados (NEXT_PUBLIC_OAUTH_PROVIDERS). */
export function OAuthButtons({ providers }: { providers: string[] }) {
  const { t } = useI18n();
  if (!providers.length) return null;
  const names: Record<string, string> = { google: "Google", apple: "Apple" };
  return (
    <div className="space-y-2">
      {providers.map((p) => (
        <form key={p} action={signInWithProvider}>
          <input type="hidden" name="provider" value={p} />
          <LangInput />
          <button className="w-full rounded-xl border border-line bg-bg py-3 font-bold transition hover:border-var">
            {fmt(t.auth.continueWith, { p: names[p] ?? p })}
          </button>
        </form>
      ))}
      <div className="flex items-center gap-3 py-1 text-xs uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" />
        {t.auth.orEmail}
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}

export function SignUpForm({ providers = [], next }: { providers?: string[]; next?: string }) {
  const { t, href } = useI18n();
  const [state, action, pending] = useActionState(signUp, {});
  const fe = state.fieldErrors ?? {};
  if (state.sent) return <AccountCreated email={state.sent} />;
  return (
    <div className="space-y-4">
      <OAuthButtons providers={providers} />
      <form action={action} className="space-y-4" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <LangInput />
        <Alerts state={state} />
        <Field label={t.auth.username} name="username" error={fe.username} defaultValue={state.values?.username} autoComplete="username" hint={t.auth.usernameHint} />
        <Field label={t.auth.email} name="email" type="email" error={fe.email} defaultValue={state.values?.email} autoComplete="email" />
        <Field label={t.auth.password} name="password" type="password" error={fe.password} autoComplete="new-password" hint={t.auth.passwordHint} />
        <div>
          <p className="text-sm font-semibold">{t.auth.howMuch}</p>
          <p className="mb-2 mt-0.5 text-xs text-muted">{t.auth.howMuchHint}</p>
          <DifficultyPicker name="difficulty" defaultValue="aficionado" />
          {fe.difficulty && <span className="mt-1 block text-xs text-ko">{translateMessage(t, fe.difficulty)}</span>}
        </div>
        <label className="flex items-start gap-3 text-sm text-muted">
          <input name="acceptTerms" type="checkbox" className="mt-0.5 h-5 w-5 accent-var" />
          <span>
            {t.auth.termsA}{" "}
            <Link href={href("/legal/privacidad")} target="_blank" className="text-text underline">
              {t.auth.termsLink}
            </Link>
            .{fe.acceptTerms && <span className="block text-xs text-ko">{translateMessage(t, fe.acceptTerms)}</span>}
          </span>
        </label>
        <button disabled={pending} className={submit}>
          {pending ? t.auth.creating : t.auth.createFree}
        </button>
      </form>
    </div>
  );
}

/** Sustituye al formulario de registro cuando la cuenta se ha creado y falta confirmar el email. */
function AccountCreated({ email }: { email: string }) {
  const { t, href } = useI18n();
  const [state, action, pending] = useActionState(resendConfirmation, {});
  return (
    <div className="text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-ok-bg text-var" aria-hidden>
        <svg viewBox="0 0 64 64" className="h-9 w-9">
          <path d="M14 33.5 27 46 50 20" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <p className="mt-5 font-display text-4xl uppercase leading-none">{t.auth.createdTitle}</p>
      <p className="mt-2 font-semibold">{t.auth.createdText}</p>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        {t.auth.sentA} <span className="font-semibold text-text">{email}</span>. {t.auth.sentB}
      </p>
      <p className="mt-2 text-xs text-muted">{t.auth.spam}</p>

      <form action={action} className="mt-6 space-y-3">
        <input type="hidden" name="email" value={email} />
        <LangInput />
        <Alerts state={state} />
        <button
          disabled={pending}
          className="w-full rounded-xl border border-line bg-bg py-3.5 font-bold transition hover:border-var disabled:opacity-60"
        >
          {pending ? t.auth.sending : t.auth.resend}
        </button>
      </form>
      <Link href={href("/jugar/diario")} className="mt-3 block text-sm font-semibold text-muted underline hover:text-text">
        {t.auth.meanwhile}
      </Link>
    </div>
  );
}

export function SignInForm({ linkError, providers = [], next }: { linkError?: string; providers?: string[]; next?: string }) {
  const { t, href } = useI18n();
  const [state, action, pending] = useActionState(signIn, {});
  const fe = state.fieldErrors ?? {};
  const linkMessage = linkError ? t.auth.linkErrors[linkError] : undefined;
  return (
    <div className="space-y-4">
      <OAuthButtons providers={providers} />
      <form action={action} className="space-y-4" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <LangInput />
        {linkMessage && !state.error && <p className="rounded-xl border border-ko bg-ko-bg px-4 py-3 text-sm">{linkMessage}</p>}
        <Alerts state={state} />
        <Field label={t.auth.email} name="email" type="email" error={fe.email} defaultValue={state.values?.email} autoComplete="email" />
        <Field label={t.auth.password} name="password" type="password" error={fe.password} autoComplete="current-password" />
        <button disabled={pending} className={submit}>
          {pending ? t.auth.signingIn : t.common.signIn}
        </button>
        <p className="text-center text-sm">
          <Link href={href("/recuperar")} className="text-muted underline-offset-2 hover:text-text hover:underline">
            {t.auth.forgot}
          </Link>
        </p>
      </form>
    </div>
  );
}

export function ResetRequestForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <LangInput />
      <Alerts state={state} />
      {!state.info && (
        <>
          <Field label={t.auth.accountEmail} name="email" type="email" error={fe.email} defaultValue={state.values?.email} autoComplete="email" />
          <button disabled={pending} className={submit}>
            {pending ? t.auth.sending : t.auth.sendLink}
          </button>
        </>
      )}
    </form>
  );
}

export function NewPasswordForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(updatePassword, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <LangInput />
      <Alerts state={state} />
      <Field label={t.auth.newPassword} name="password" type="password" error={fe.password} autoComplete="new-password" hint={t.auth.passwordHint} />
      <Field label={t.auth.repeatPassword} name="confirm" type="password" error={fe.confirm} autoComplete="new-password" />
      <button disabled={pending} className={submit}>
        {pending ? t.auth.savingPass : t.auth.savePass}
      </button>
    </form>
  );
}
