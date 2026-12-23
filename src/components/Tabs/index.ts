export { Tabs } from "./Tabs";
export type {
  TabsAppearance,
  TabsOrientation,
  TabsProps,
  TabsVariant,
} from "./Tabs";
export { TabsList } from "./TabsList";
export type { TabsListProps } from "./TabsList";
export { TabsTrigger } from "./TabsTrigger";
export type { TabsTriggerProps } from "./TabsTrigger";
export { TabsContent } from "./TabsContent";
export type { TabsContentProps } from "./TabsContent";
// B-04 (RC1): useTabs y TabsContextValue retirados del API público.
// Acceso interno solo desde sub-componentes vía import directo.
