/**
 * Props for components carried over from the first prototype. They are intentionally open
 * (any key) so the port could land in one step; each feature replaces it with its own Props
 * interface as it is touched. New components must declare real Props types.
 */
export type AnyProps = Record<string, any>;
