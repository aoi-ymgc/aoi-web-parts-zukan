"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import type { Suggestion } from "../data/search";

// Keep native input and submission inert until React can handle them.
const subscribeToReadiness = () => () => {};
const getClientReadiness = () => true;
const getSsrReadiness = () => false;

export function SearchBox({ query, suggestions, onQuery, onSearch, shortcut = true }: {
  query: string;
  suggestions: Suggestion[];
  onQuery: (query: string) => void;
  onSearch: (query: string) => void;
  shortcut?: boolean;
}) {
  const ready = useSyncExternalStore(subscribeToReadiness, getClientReadiness, getSsrReadiness);
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const open = focused && !dismissed && draft === null && suggestions.length > 0;
  const current = open ? suggestions[active] : undefined;

  useEffect(() => {
    if (!shortcut) return;
    const onShortcut = (event: globalThis.KeyboardEvent) => {
      if (event.isComposing || event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey ||
        (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]"))) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [shortcut]);

  const submit = (selected?: Suggestion) => {
    if (selected) onQuery(selected.label);
    setDismissed(true);
    setActive(-1);
    onSearch(selected?.label ?? query);
  };

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      setDismissed(true);
      setActive(-1);
      event.preventDefault();
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length) {
      event.preventDefault();
      setDismissed(false);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = !open || active < 0 ? (step > 0 ? 0 : suggestions.length - 1) : (active + step + suggestions.length) % suggestions.length;
      setActive(next);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      submit(current);
    }
  };

  return (
    <form className="search-shell" role="search" onSubmit={(event) => {
      event.preventDefault();
      if (!composing.current) submit(current);
    }}>
      <label className="search-caption" htmlFor="catalog-query">やりたいこと、困っていること</label>
      <div className="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          id="catalog-query"
          ref={input}
          disabled={!ready}
          value={draft ?? query}
          maxLength={160}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label="Webパーツを検索"
          aria-autocomplete="list"
          aria-controls="catalog-suggestions"
          aria-expanded={open}
          aria-activedescendant={current ? "catalog-suggestion-" + active : undefined}
          placeholder="名前・動き・症状で検索"
          onFocus={() => { setFocused(true); setDismissed(false); }}
          onBlur={() => { setFocused(false); setActive(-1); }}
          onCompositionStart={(event) => {
            composing.current = true;
            setDraft(event.currentTarget.value);
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            setDraft(null);
            setActive(-1);
            setDismissed(false);
            onQuery(event.currentTarget.value);
          }}
          onChange={(event) => {
            const value = event.target.value;
            if (composing.current) { setDraft(value); return; }
            setActive(-1);
            setDismissed(false);
            onQuery(value);
          }}
          onKeyDown={keyDown}
        />
        {query && <button className="search-clear" type="button" aria-label="検索キーワードをクリア" onClick={() => {
          setActive(-1);
          onQuery("");
          input.current?.focus();
        }}>×</button>}
        {shortcut && <kbd aria-hidden="true">/</kbd>}
        <button className="search-submit" type="submit" disabled={!ready}>探す</button>
      </div>
      <ul className="search-suggestions" id="catalog-suggestions" role="listbox" aria-label="検索候補" hidden={!open}>
        {suggestions.map((option, index) => (
          <li id={"catalog-suggestion-" + index} role="option" aria-selected={active === index}
            key={option.slug + ":" + option.label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => submit(option)}>
            <span>{option.label}</span>{option.technique !== option.label && <small>{option.technique}</small>}
          </li>
        ))}
      </ul>
    </form>
  );
}
