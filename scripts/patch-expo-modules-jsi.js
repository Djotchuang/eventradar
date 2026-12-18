#!/usr/bin/env node
// Patches expo-modules-jsi to fix a Swift 6 region isolation bug:
// JavaScriptObject.swift:946 sends a non-Sendable pointer into an assumeIsolated
// closure. The fix converts it to Int (Sendable) before the capture and reconstructs
// the pointer inside the closure. The closure runs synchronously via assumeIsolated
// so the pointer remains valid throughout.
const fs = require('fs');
const path = require('path');

const jsoPath = path.join(
  __dirname,
  '../node_modules/expo-modules-jsi/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift'
);

const before = `    // The isolated closure below runs synchronously on this thread.
    nonisolated(unsafe) let slot = buffer.baseAddress!
    expo.emplaceUndefined(slot)
    defer {
      expo.destroyValues(slot, 1)
    }
    // The runtime can't be deallocated during a call on its JavaScript thread, so it's borrowed without
    // a retain.
    try runtime._withUnsafeGuaranteedRef { runtime in
      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(slot), runtime)
      }
    }`;

const after = `    // The isolated closure below runs synchronously on this thread.
    nonisolated(unsafe) let slot = buffer.baseAddress!
    expo.emplaceUndefined(slot)
    defer {
      expo.destroyValues(slot, 1)
    }
    // Convert to Int (Sendable) before the assumeIsolated closure capture to satisfy Swift 6
    // region isolation analysis. The closure runs synchronously on the current thread via
    // assumeIsolated, so the stack-allocated pointer remains valid throughout.
    let slotBits = Int(bitPattern: slot)
    // The runtime can't be deallocated during a call on its JavaScript thread, so it's borrowed without
    // a retain.
    try runtime._withUnsafeGuaranteedRef { runtime in
      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(UnsafeMutablePointer(bitPattern: slotBits)!), runtime)
      }
    }`;

if (!fs.existsSync(jsoPath)) {
  console.log('[patch-expo-modules-jsi] File not found, skipping.');
  process.exit(0);
}

let content = fs.readFileSync(jsoPath, 'utf8');
if (content.includes(after)) {
  console.log('[patch-expo-modules-jsi] Already patched.');
} else if (content.includes(before)) {
  content = content.replace(before, after);
  fs.writeFileSync(jsoPath, content, 'utf8');
  // Clear the xcframework build cache so the next build picks up the change
  const productsDir = path.join(
    __dirname,
    '../node_modules/expo-modules-jsi/apple/Products'
  );
  if (fs.existsSync(productsDir)) {
    for (const slice of fs.readdirSync(productsDir)) {
      const hashFile = path.join(productsDir, slice, '.build-hash');
      if (fs.existsSync(hashFile)) fs.unlinkSync(hashFile);
    }
  }
  console.log('[patch-expo-modules-jsi] Patched JavaScriptObject.swift successfully.');
} else {
  console.log('[patch-expo-modules-jsi] Pattern not found — patch may already be applied or the file changed.');
}
