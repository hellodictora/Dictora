import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  agreementDocument,
  agreementFacts,
  agreementLink,
  agreementTerms,
  agreementToOpen,
  changePending,
  changeRequestBody,
  agreedAgreement,
  currentAgreement,
  openedAgreementId,
  pendingAgreement,
  type AgreementVersion,
} from "@/lib/app/agreement-review";
import {
  acceptPendingRevision,
  requestAgreementChange,
  reviseInquiryAgreement,
  type SavedInquiry,
} from "@/lib/app/availability-inquiry";
import { useLocale } from "@/lib/app/locale";

/** The agreement on the booking. A sample is labeled when no approved template or signing service is connected. */
export function AgreementReview({
  inquiry,
  viewer,
  onUpdated,
}: {
  inquiry: SavedInquiry;
  viewer: "guest" | "artist";
  onUpdated: () => void;
}) {
  const { t } = useLocale();
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [term, setTerm] = useState<(typeof agreementTerms)[number]>("Service hours");
  const [note, setNote] = useState("");
  const [end, setEnd] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const read = () => setOpenedId(openedAgreementId());
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const versions = inquiry.agreements ?? [];
  const opened = agreementToOpen(versions, openedId);
  const agreement = opened.agreement;
  const pending = agreement ? changePending(inquiry.messages, agreement) : false;
  if (!agreement) return null;
  const facts = agreementFacts(agreement);
  const current = currentAgreement(versions);
  function sendChange() {
    const request = changeRequestBody(term, note);
    if ("error" in request) {
      setError(request.error);
      return;
    }
    const saved = requestAgreementChange(inquiry.inquiryKey, viewer, request.body);
    if (!saved) {
      setError("This change could not be sent.");
      return;
    }
    setNote("");
    setError("");
    onUpdated();
  }
  function sendRevision() {
    const amount = Number(price);
    const result = reviseInquiryAgreement(inquiry.inquiryKey, end, amount);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError("");
    onUpdated();
  }
  return (
    <div id={`agreement-${inquiry.inquiryKey}`} className="grid min-w-0 gap-3 py-4">
      <h3 className="text-sm font-medium">{t("Agreement")}</h3>
      {agreement.sample ? (
        <p data-agreement-sample className="break-words text-sm">
          {t("Sample agreement. An approved template is not stored, and signing is not connected.")}
        </p>
      ) : null}
      {opened.notice ? (
        <p role="status" data-agreement-notice className="break-words text-sm font-medium">
          {t(opened.notice)}
        </p>
      ) : null}
      <p data-agreement-version={agreement.version} className="text-sm">
        {t("Version")} {agreement.version}
        {current && agreement.id === current.id && agreement.signatures.length < 2
          ? ` · ${t("Awaiting approval")}`
          : ""}
      </p>
      {agreement.version > 1 ? (
        <p className="break-words text-sm">
          {t(viewer === agreement.reviewer ? "You need to review this version." : "The guest needs to review this version.")}
        </p>
      ) : null}
      {pendingAgreement(versions, inquiry.agreedAgreementId) &&
      agreedAgreement(versions, inquiry.agreedAgreementId)?.id !== agreement.id ? (
        <p className="break-words text-sm">{t("The agreed terms stay in place while this revision is pending.")}</p>
      ) : null}
      {viewer === "guest" &&
      pendingAgreement(versions, inquiry.agreedAgreementId)?.id === agreement.id &&
      (agreement.start !== agreedAgreement(versions, inquiry.agreedAgreementId)?.start ||
        agreement.end !== agreedAgreement(versions, inquiry.agreedAgreementId)?.end) ? (
        <Button
          type="button"
          className="h-11 w-full sm:w-auto sm:justify-self-start"
          onClick={() => {
            const result = acceptPendingRevision(inquiry.inquiryKey);
            setError(result.error ?? "");
            if (!result.error) onUpdated();
          }}
        >
          {t("Confirm the new time")}
        </Button>
      ) : null}
      <dl className="grid gap-3">
        {facts.map((fact) => (
          <div key={fact.label} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{t(fact.label)}</dt>
            <dd data-agreement-fact={fact.label} className="break-words text-sm">
              {fact.value === "The agreement does not list this." ? t(fact.value) : fact.value}
            </dd>
          </div>
        ))}
      </dl>
      {agreement.changes.length ? (
        <div data-agreement-changes>
          <h4 className="text-sm font-medium">{t("What changed")}</h4>
          <ul className="mt-1 space-y-1 text-sm">
            {agreement.changes.map((change) => (
              <li key={change.field} className="break-words">
                {t(change.field)} {change.from} → {change.to}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <details className="min-w-0">
        <summary className="cursor-pointer text-sm font-medium">{t("Full agreement")}</summary>
        <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm">
          {agreementDocument(agreement, inquiry.artistName, inquiry.guestName)}
        </pre>
      </details>
      <div>
        <h4 className="text-sm font-medium">{t("Signing history")}</h4>
        {agreement.signatures.length ? (
          <ul className="mt-1 space-y-1 text-sm">
            {agreement.signatures.map((signature) => (
              <li key={`${signature.role}-${signature.at}`} className="break-words">
                {signature.name} · {signature.at}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm">{t("No signatures on this version.")}</p>
        )}
        <p className="mt-1 break-words text-sm text-muted-foreground">
          {t("Electronic signing is not connected.")}
        </p>
      </div>
      <p className="break-words text-sm">
        <a className="underline" href={`#attorney=${agreement.id}`}>
          {t("Attorney review")} · {t("Version")} {agreement.version}
        </a>
      </p>
      <p id={`attorney-${agreement.id}`} className="break-words text-sm text-muted-foreground">
        {t("This version is not assigned to an attorney.")}
      </p>
      <form
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          sendChange();
        }}
      >
        <label className="text-sm">
          {t("Term")}
          <select
            aria-label={t("Term")}
            value={term}
            onChange={(event) => setTerm(event.target.value as (typeof agreementTerms)[number])}
            className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
          >
            {agreementTerms.map((item) => (
              <option key={item} value={item}>
                {t(item)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {t("Request a change")}
          <textarea
            aria-label={t("Request a change")}
            value={note}
            maxLength={4000}
            onChange={(event) => setNote(event.target.value)}
            className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-3"
          />
        </label>
        <Button type="submit" variant="outline" className="h-11 w-full sm:w-auto sm:justify-self-start">
          {t("Request a change")}
        </Button>
      </form>
      {viewer === "artist" && pending ? (
        <form
          id={`revise-${inquiry.inquiryKey}`}
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            sendRevision();
          }}
        >
          <label className="text-sm">
            {t("End time")}
            <input
              aria-label={t("End time")}
              type="time"
              value={end}
              required
              onChange={(event) => setEnd(event.target.value)}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
            />
          </label>
          <label className="text-sm">
            {t("Price")}
            <input
              aria-label={t("Price")}
              inputMode="decimal"
              value={price}
              required
              onChange={(event) => setPrice(event.target.value)}
              className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3"
            />
          </label>
          <Button type="submit" className="h-11 w-full sm:w-auto sm:justify-self-start">
            {t("Send revised agreement")}
          </Button>
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      ) : null}
      {versions.length > 1 ? (
        <div>
          <h4 className="text-sm font-medium">{t("Earlier versions")}</h4>
          <ul className="mt-2 space-y-2 text-sm">
            {versions
              .filter((item) => item.id !== agreement.id)
              .map((item) => (
                <VersionLine key={item.id} version={item} />
              ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function VersionLine({ version }: { version: AgreementVersion }) {
  const { t } = useLocale();
  return (
    <li data-agreement-history={version.id} className="min-w-0 break-words">
      <a className="underline" href={agreementLink(version.id)}>
        {t("Version")} {version.version}
      </a>
      <span className="mt-1 block">
        {version.signatures.length
          ? version.signatures.map((item) => item.name).join(", ")
          : t("No signatures on this version.")}
      </span>
    </li>
  );
}
