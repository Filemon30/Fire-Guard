"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "fireguard:sidebar-collapsed";
const CHANGE_EVENT = "fireguard:sidebar-change";

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSnapshot() {
  return false;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setCollapsed(next: boolean) {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Preference persistence is optional.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return { collapsed, setCollapsed };
}
