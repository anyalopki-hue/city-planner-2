/** `class:`, `use:` and `{@const}` still work in Svelte 5 and are used on purpose; every other warning is shown. */
const KNOWN = new Set(["class_directive_deprecated", "action_deprecated", "const_tag_deprecated"]);
export default { compilerOptions: { warningFilter: (w) => !KNOWN.has(w.code) } };
