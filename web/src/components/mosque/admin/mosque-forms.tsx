"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Badge } from "@/components/finance/ui/badge";
import { Button } from "@/components/finance/ui/button";
import { TextField } from "@/components/finance/ui/form-field";
import { Modal } from "@/components/finance/ui/modal";
import { InlineNotice } from "@/components/finance/ui/states";
import { useMutation } from "@/components/ui/use-resource";
import {
  addAdminMosqueStaff,
  createAdminMosque,
  updateAdminMosque,
  type AdminMosqueDetail,
  type MosqueStatus,
  type UpdateMosqueInput,
} from "@/services/adminMosqueService";

const MIN_PASSWORD = 8;

export function MosqueStatusBadge({ status }: { status: MosqueStatus }) {
  if (status === "active") return <Badge tone="success">Active</Badge>;
  if (status === "suspended") return <Badge tone="danger">Suspended</Badge>;
  return <Badge tone="neutral">Inactive</Badge>;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Leaves out blank fields. The API validates an empty string as a value, so `email: ""` is refused. */
function filled<T extends Record<string, string>>(values: T): Partial<T> {
  const entries = Object.entries(values)
    .map(([key, value]) => [key, value.trim()])
    .filter(([, value]) => value !== "");
  return Object.fromEntries(entries) as Partial<T>;
}

type FormModalProps = {
  title: string;
  description: string;
  submitLabel: string;
  pending: boolean;
  error: string | undefined;
  size?: "sm" | "md" | "lg";
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
};

function FormModal({ title, description, submitLabel, pending, error, size, onClose, onSubmit, children }: FormModalProps) {
  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={description}
      size={size}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSubmit} disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          if (!pending) onSubmit();
        }}
        className="space-y-6"
      >
        {error ? (
          <InlineNotice tone="danger" icon="alert">
            {error}
          </InlineNotice>
        ) : null}
        {children}
        {/* Lets Enter submit; the visible button is in the footer, outside this form. */}
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold text-[#0d4d3b]">{children}</h3>;
}

type SavedProps = { onClose: () => void; onSaved: (mosque: AdminMosqueDetail) => void };

export function RegisterMosqueModal({ onClose, onSaved }: SavedProps) {
  const [form, setForm] = useState({
    name: "",
    code: "",
    slug: "",
    domain: "",
    timezone: "Asia/Dhaka",
    phone: "",
    email: "",
    addressLine: "",
    city: "",
    district: "",
    country: "Bangladesh",
    adminFullName: "",
    adminEmail: "",
    adminPassword: "",
    adminPhone: "",
  });
  const [slugEdited, setSlugEdited] = useState(false);
  const [problem, setProblem] = useState<string>();
  const create = useMutation(createAdminMosque);

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [key]: value }));
    },
  });

  const submit = async () => {
    const slug = slugify(form.slug);
    if (!form.name.trim() || !form.adminFullName.trim() || !form.adminEmail.trim()) {
      setProblem("Fill in the mosque name, and the administrator's name and email.");
      return;
    }
    if (!slug) {
      setProblem("Enter a web address in English letters or numbers, for example dhanmondi-central.");
      return;
    }
    if (form.adminPassword.length < MIN_PASSWORD) {
      setProblem(`The password needs at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setProblem(undefined);

    const { adminPassword, ...rest } = form;
    const result = await create.run({
      ...filled(rest),
      name: form.name.trim(),
      slug,
      adminFullName: form.adminFullName.trim(),
      adminEmail: form.adminEmail.trim(),
      adminPassword,
    });
    if (result.ok) onSaved(result.data);
  };

  return (
    <FormModal
      title="Register a mosque"
      description="Creates the mosque and its first administrator, who can sign in straight away."
      submitLabel="Register mosque"
      size="lg"
      pending={create.pending}
      error={problem ?? create.error}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <div>
        <SectionTitle>Mosque</SectionTitle>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label="Name"
            required
            maxLength={160}
            value={form.name}
            onChange={(event) => {
              const name = event.target.value;
              setForm((current) => ({ ...current, name, slug: slugEdited ? current.slug : slugify(name) }));
            }}
          />
          <TextField
            label="Web address"
            required
            maxLength={64}
            hint="Used in the public link. It cannot be changed here later."
            value={form.slug}
            onChange={(event) => {
              const slug = event.target.value.toLowerCase();
              setSlugEdited(true);
              setForm((current) => ({ ...current, slug }));
            }}
          />
          <TextField label="Code" maxLength={32} hint="Leave blank to number it automatically." {...field("code")} />
          <TextField label="Domain" maxLength={255} placeholder="dhanmondi.mostak.tech" {...field("domain")} />
          <TextField label="Email" type="email" maxLength={160} {...field("email")} />
          <TextField label="Phone" type="tel" maxLength={32} {...field("phone")} />
          <TextField label="Address" maxLength={255} containerClassName="sm:col-span-2" {...field("addressLine")} />
          <TextField label="City" {...field("city")} />
          <TextField label="District" {...field("district")} />
          <TextField label="Country" {...field("country")} />
          <TextField label="Time zone" {...field("timezone")} />
        </div>
      </div>

      <div className="border-t border-[#e7e6dc] pt-5">
        <SectionTitle>First administrator</SectionTitle>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="Full name" required maxLength={120} autoComplete="off" {...field("adminFullName")} />
          <TextField label="Phone" type="tel" maxLength={32} autoComplete="off" {...field("adminPhone")} />
          <TextField label="Sign-in email" type="email" required maxLength={160} autoComplete="off" {...field("adminEmail")} />
          <TextField
            label="Password"
            type="password"
            required
            autoComplete="new-password"
            hint={`At least ${MIN_PASSWORD} characters. It is not shown again.`}
            {...field("adminPassword")}
          />
        </div>
      </div>
    </FormModal>
  );
}

const EDITABLE = [
  "name",
  "code",
  "domain",
  "email",
  "phone",
  "website",
  "addressLine",
  "city",
  "district",
  "country",
  "postalCode",
  "timezone",
] as const;

type EditableField = (typeof EDITABLE)[number];

/** Fields that always hold a value, so they cannot be cleared. */
const NOT_CLEARABLE: readonly EditableField[] = ["name", "code", "timezone"];

export function EditMosqueModal({ mosque, onClose, onSaved }: SavedProps & { mosque: AdminMosqueDetail }) {
  const [form, setForm] = useState(
    () => Object.fromEntries(EDITABLE.map((key) => [key, mosque[key] ?? ""])) as Record<EditableField, string>,
  );
  const [problem, setProblem] = useState<string>();
  const update = useMutation((input: UpdateMosqueInput) => updateAdminMosque(mosque.id, input));

  const field = (key: EditableField) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [key]: value }));
    },
  });

  const submit = async () => {
    const changes: Partial<Record<EditableField, string | null>> = {};
    for (const key of EDITABLE) {
      const value = form[key].trim();
      const before = mosque[key] ?? "";
      if (value === before) continue;
      if (!value && NOT_CLEARABLE.includes(key)) {
        setProblem("The name, code and time zone cannot be blank.");
        return;
      }
      changes[key] = value || null;
    }
    setProblem(undefined);

    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    const result = await update.run(changes as UpdateMosqueInput);
    if (result.ok) onSaved(result.data);
  };

  return (
    <FormModal
      title={`Edit ${mosque.name}`}
      description={`Public web address: /${mosque.slug}`}
      submitLabel="Save changes"
      pending={update.pending}
      error={problem ?? update.error}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Name" required maxLength={160} {...field("name")} />
        <TextField label="Code" maxLength={32} {...field("code")} />
        <TextField label="Email" type="email" maxLength={160} {...field("email")} />
        <TextField label="Phone" type="tel" maxLength={32} {...field("phone")} />
        <TextField label="Domain" maxLength={255} {...field("domain")} />
        <TextField label="Website" maxLength={255} {...field("website")} />
        <TextField label="Address" maxLength={255} containerClassName="sm:col-span-2" {...field("addressLine")} />
        <TextField label="City" {...field("city")} />
        <TextField label="District" {...field("district")} />
        <TextField label="Postal code" {...field("postalCode")} />
        <TextField label="Country" {...field("country")} />
        <TextField label="Time zone" required {...field("timezone")} />
      </div>
    </FormModal>
  );
}

export function AddMosqueAdminModal({
  mosque,
  onClose,
  onSaved,
}: SavedProps & { mosque: Pick<AdminMosqueDetail, "id" | "name"> }) {
  const [form, setForm] = useState({ fullName: "", email: "", password: "", phone: "" });
  const [problem, setProblem] = useState<string>();
  const add = useMutation((input: Parameters<typeof addAdminMosqueStaff>[1]) => addAdminMosqueStaff(mosque.id, input));

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [key]: value }));
    },
  });

  const submit = async () => {
    if (!form.fullName.trim() || !form.email.trim()) {
      setProblem("Fill in the name and email.");
      return;
    }
    if (form.password.length < MIN_PASSWORD) {
      setProblem(`The password needs at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setProblem(undefined);
    const result = await add.run({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
      ...filled({ phone: form.phone }),
    });
    if (result.ok) onSaved(result.data);
  };

  return (
    <FormModal
      title="Add an administrator"
      description={`This person will be able to manage ${mosque.name}, and no other mosque.`}
      submitLabel="Add administrator"
      pending={add.pending}
      error={problem ?? add.error}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Full name" required maxLength={120} autoComplete="off" {...field("fullName")} />
        <TextField label="Phone" type="tel" maxLength={32} autoComplete="off" {...field("phone")} />
        <TextField label="Sign-in email" type="email" required maxLength={160} autoComplete="off" {...field("email")} />
        <TextField
          label="Password"
          type="password"
          required
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD} characters. It is not shown again.`}
          {...field("password")}
        />
      </div>
    </FormModal>
  );
}
