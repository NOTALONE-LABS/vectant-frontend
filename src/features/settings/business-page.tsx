"use client";

import { CircleCheck, Clock, FileText, TriangleAlert, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, KeyValues } from "@/components/ui/feedback";
import { TextareaField, TextField } from "@/components/ui/field";
import { Card, CardHeader, Chip, RowIcon, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { useAccess } from "@/lib/access";
import { useErrorMessage } from "@/lib/api/errors";
import { useMe } from "@/lib/api/queries";
import { useFormat } from "@/lib/i18n/format";
import { useBusinessProfile, useUpdateProfile, useUploadDocument } from "./api";
import type { BusinessDocument, BusinessProfile, EditableProfile } from "./model";
import { SettingsHeader } from "./settings-page";

const MAX_BYTES = 10 * 1024 * 1024;

export function BusinessPage() {
  const t = useTranslations("settings.business");
  const { data, error, refetch } = useBusinessProfile();
  const { data: me } = useMe();
  const { can } = useAccess();
  const format = useFormat();
  const [editing, setEditing] = useState(false);
  const needed = data?.documents.filter((d) => d.status === "needed") ?? [];
  const verification = me?.business.verification;

  return (
    <>
      <SettingsHeader section="business" />
      {error ? (
        <Card>
          <ErrorState error={error} onRetry={refetch} />
        </Card>
      ) : !data ? (
        <Card className="grid gap-4 p-6">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
        </Card>
      ) : (
        <>
          {needed.length > 0 && (
            <Alert tone="warning" title={t("neededTitle", { count: needed.length })}>
              {t("neededBody")}
            </Alert>
          )}

          <Card>
            <CardHeader title={t("details")}>
              <span className="flex items-center gap-2">
                {verification === "approved" ? (
                  <Chip variant="positive" icon={<CircleCheck strokeWidth={1.5} />}>{t("verified")}</Chip>
                ) : verification ? (
                  <Chip variant="warning" icon={<Clock strokeWidth={1.5} />}>{t(`verification.${verification}`)}</Chip>
                ) : null}
                {can("settings.manage") && (
                  <Button size="sm" onClick={() => setEditing(true)}>
                    {t("edit")}
                  </Button>
                )}
              </span>
            </CardHeader>
            <div className="grid gap-6 px-4 pb-6 md:grid-cols-2 md:px-6">
              <KeyValues
                items={[
                  { label: t("legalName"), value: data.legalName },
                  { label: t("tradingName"), value: data.tradingName },
                  { label: t("registrationNumber"), value: <span className="font-mono text-mono">{data.registrationNumber}</span> },
                  { label: t("country"), value: data.country },
                  { label: t("incorporatedOn"), value: new Intl.DateTimeFormat(format.locale, { dateStyle: "long" }).format(new Date(data.incorporatedOn)) },
                  { label: t("industry"), value: data.industry },
                ]}
              />
              <KeyValues
                items={[
                  { label: t("address"), value: data.address },
                  { label: t("website"), value: data.website },
                  { label: t("email"), value: data.email },
                  { label: t("phone"), value: data.phone },
                ]}
              />
            </div>
            <p className="border-t border-border px-4 py-4 text-body-small text-text-muted md:px-6">{t("lockedNote")}</p>
          </Card>

          <Card id="documents">
            <CardHeader title={t("documents")} />
            <ul>
              {data.documents.map((doc) => (
                <li key={doc.id} className="border-t border-border first:border-t-0">
                  <DocumentRow doc={doc} />
                </li>
              ))}
            </ul>
          </Card>

          {editing && <EditDialog profile={data} onClose={() => setEditing(false)} />}
        </>
      )}
    </>
  );
}

function DocumentRow({ doc }: { doc: BusinessDocument }) {
  const t = useTranslations("settings.business");
  const format = useFormat();
  const upload = useUploadDocument();
  const errorMessage = useErrorMessage();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string>();

  const onFile = (file?: File) => {
    if (!file) return;
    if (file.size > MAX_BYTES) return setProblem(t("tooBig"));
    setProblem(undefined);
    upload.mutate({ id: doc.id, fileName: file.name }, { onSuccess: () => toast(t("uploaded", { name: doc.name })) });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-4 md:flex-nowrap md:px-6">
      <RowIcon tone={doc.status === "needed" ? "warning" : "neutral"}>{doc.status === "needed" ? <TriangleAlert strokeWidth={1.5} /> : <FileText strokeWidth={1.5} />}</RowIcon>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="strong">{doc.name}</span>
        <span className="text-body-small text-text-muted">
          {doc.fileName && doc.uploadedAt ? t("uploadedOn", { file: doc.fileName, date: format.day(doc.uploadedAt) }) : doc.detail}
        </span>
        {(problem || upload.isError) && <span className="text-body-small text-negative">{problem ?? errorMessage(upload.error)}</span>}
      </div>
      {doc.status === "verified" && <Chip variant="positive" icon={<CircleCheck strokeWidth={1.5} />}>{t("status.verified")}</Chip>}
      {doc.status === "in_review" && <Chip variant="info" icon={<Clock strokeWidth={1.5} />}>{t("status.in_review")}</Chip>}
      {doc.status === "needed" && (
        <>
          <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => onFile(e.target.files?.[0])} />
          <Button variant="primary" size="sm" loading={upload.isPending} onClick={() => input.current?.click()} className="ms-auto">
            <Upload strokeWidth={1.5} />
            {t("upload")}
          </Button>
        </>
      )}
    </div>
  );
}

function EditDialog({ profile, onClose }: { profile: BusinessProfile; onClose: () => void }) {
  const t = useTranslations("settings.business");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const update = useUpdateProfile();
  const [form, setForm] = useState<EditableProfile>({ tradingName: profile.tradingName, address: profile.address, website: profile.website, email: profile.email, phone: profile.phone });
  const set = (key: keyof EditableProfile) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const emailBad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim());

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={t("edit")} size="flow">
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-4 px-6 pb-6 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (emailBad) return;
          update.mutate(form, {
            onSuccess: () => {
              toast(t("saved"));
              onClose();
            },
          });
        }}
      >
        <TextField label={t("tradingName")} value={form.tradingName} onChange={set("tradingName")} required />
        <TextareaField label={t("address")} value={form.address} onChange={set("address")} hint={t("addressHint")} required />
        <TextField label={t("website")} type="url" value={form.website} onChange={set("website")} />
        <TextField label={t("email")} type="email" value={form.email} onChange={set("email")} error={emailBad ? t("emailError") : undefined} />
        <TextField label={t("phone")} type="tel" value={form.phone} onChange={set("phone")} />
        {update.isError && <Alert tone="negative" title={errorMessage(update.error)} />}
        <Button type="submit" variant="primary" size="lg" loading={update.isPending} disabled={emailBad}>
          {tc("save")}
        </Button>
      </form>
    </Dialog>
  );
}
