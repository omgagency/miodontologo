"use client";

import * as RS from "@radix-ui/react-select";
import { Children, isValidElement, useState, type ReactElement, type ReactNode } from "react";

/**
 * Select con estilo propio (Radix UI) que reemplaza al <Select> nativo.
 * Se usa igual que un <Select>: recibe <option value="...">texto</option> como hijos,
 * y envía su valor en formularios mediante un input oculto con el mismo `name`.
 */

const EMPTY = "__vacio__"; // Radix no admite value="" en los ítems

type OptionProps = { value?: string | number; children?: ReactNode; disabled?: boolean };

function text(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return text(node.props.children);
  return "";
}

function readOptions(children: ReactNode) {
  const out: { value: string; label: string; disabled?: boolean }[] = [];
  Children.forEach(children, (child) => {
    if (Array.isArray(child)) {
      out.push(...readOptions(child));
      return;
    }
    if (!isValidElement(child)) return;
    const el = child as ReactElement<OptionProps & { children?: ReactNode }>;
    if (el.type === "option") {
      const label = text(el.props.children);
      out.push({ value: String(el.props.value ?? label), label, disabled: el.props.disabled });
    } else if (el.props.children) {
      out.push(...readOptions(el.props.children));
    }
  });
  return out;
}

const enc = (v: string) => (v === "" ? EMPTY : v);
const dec = (v: string) => (v === EMPTY ? "" : v);

export function Select({
  name,
  id,
  value,
  defaultValue,
  onChange,
  className = "",
  required,
  disabled,
  children,
  "aria-label": ariaLabel,
}: {
  name?: string;
  id?: string;
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  children: ReactNode;
  "aria-label"?: string;
}) {
  const options = readOptions(children);
  const initial = defaultValue != null ? String(defaultValue) : (options[0]?.value ?? "");
  const [inner, setInner] = useState(initial);
  const current = value != null ? String(value) : inner;
  const selected = options.find((o) => o.value === current);

  return (
    <>
      <RS.Root
        value={enc(current)}
        disabled={disabled}
        onValueChange={(v) => {
          const real = dec(v);
          setInner(real);
          onChange?.({ target: { value: real, name } });
        }}
      >
        <RS.Trigger
          id={id}
          aria-label={ariaLabel}
          className={`input group flex items-center justify-between gap-2 text-left data-[placeholder]:text-slate-400 ${className}`}
        >
          <span className="truncate">
            <RS.Value>{selected?.label ?? ""}</RS.Value>
          </span>
          <RS.Icon className="shrink-0 text-slate-400 transition group-data-[state=open]:rotate-180">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </RS.Icon>
        </RS.Trigger>
        <RS.Portal>
          <RS.Content
            position="popper"
            sideOffset={6}
            className="z-[1000] max-h-[min(var(--radix-select-content-available-height),320px)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border border-sand-200 bg-white p-1.5 shadow-xl shadow-brand-900/10"
          >
            <RS.Viewport>
              {options.map((o) => (
                <RS.Item
                  key={o.value}
                  value={enc(o.value)}
                  disabled={o.disabled}
                  className="relative flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 outline-none data-[disabled]:opacity-40 data-[highlighted]:bg-brand-50 data-[state=checked]:font-semibold data-[highlighted]:text-brand-900 data-[state=checked]:text-brand-800"
                >
                  <RS.ItemText>{o.label}</RS.ItemText>
                  <RS.ItemIndicator>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                      <path d="m5 12 5 5L20 7" />
                    </svg>
                  </RS.ItemIndicator>
                </RS.Item>
              ))}
            </RS.Viewport>
          </RS.Content>
        </RS.Portal>
      </RS.Root>
      {name && <input type="hidden" name={name} value={current} required={required} />}
    </>
  );
}
