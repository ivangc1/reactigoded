/**
 * `<Comp prop={cond ? valor : undefined}>` con `exactOptionalPropertyTypes: true`: toda prop opcional que
 * alguien querría pasar así admite `undefined` por escrito.
 *
 * `href` es otro caso: con `undefined` el componente es un botón, y con un texto, un enlace. Los dos tienen que
 * compilar.
 */
import {
  Chip,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  Alert,
  Dialog,
  DialogContent,
  Tooltip,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  Sidebar,
  SidebarNav,
  SidebarItem,
  Pagination,
  Rating,
  Slider,
  Stepper,
  Step,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  ThemeToggle,
  NavbarLogo,
  type Theme,
} from "reactigoded";

// Lo que en una app sería `cond ? valor : undefined`.
declare const maybeStr: string | undefined;
declare const maybeArr: string[] | undefined;
declare const maybeBool: boolean | undefined;
declare const maybeSingleFn: ((value: string | null) => void) | undefined;
declare const maybeMultiFn: ((value: string[]) => void) | undefined;
declare const maybeOpenChangeFn: ((open: boolean) => void) | undefined;
declare const maybeNum: number | undefined;
declare const maybeSliderFn: ((value: number) => void) | undefined;
declare const maybeTheme: Theme | undefined;

export const TooltipOpenDelay = (
  <Tooltip content="Pista" openDelay={maybeNum}>
    <button type="button">x</button>
  </Tooltip>
);

export const AccordionSingleValue = (
  <Accordion type="single" value={maybeStr}>
    <AccordionItem value="a">
      <AccordionTrigger>A</AccordionTrigger>
      <AccordionContent>x</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const AccordionSingleDefaultValue = (
  <Accordion type="single" defaultValue={maybeStr}>
    <AccordionItem value="a">
      <AccordionTrigger>A</AccordionTrigger>
      <AccordionContent>x</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const AccordionSingleOnValueChange = (
  <Accordion type="single" onValueChange={maybeSingleFn}>
    <AccordionItem value="a">
      <AccordionTrigger>A</AccordionTrigger>
      <AccordionContent>x</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const AccordionMultipleValue = (
  <Accordion type="multiple" value={maybeArr}>
    <AccordionItem value="a">
      <AccordionTrigger>A</AccordionTrigger>
      <AccordionContent>x</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const AccordionMultipleDefaultValue = (
  <Accordion type="multiple" defaultValue={maybeArr}>
    <AccordionItem value="a">
      <AccordionTrigger>A</AccordionTrigger>
      <AccordionContent>x</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const AccordionMultipleOnValueChange = (
  <Accordion type="multiple" onValueChange={maybeMultiFn}>
    <AccordionItem value="a">
      <AccordionTrigger>A</AccordionTrigger>
      <AccordionContent>x</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const DialogOpen = (
  <Dialog open={maybeBool}>
    <DialogContent>x</DialogContent>
  </Dialog>
);

export const DialogDefaultOpen = (
  <Dialog defaultOpen={maybeBool}>
    <DialogContent>x</DialogContent>
  </Dialog>
);

export const DialogOnOpenChange = (
  <Dialog onOpenChange={maybeOpenChangeFn}>
    <DialogContent>x</DialogContent>
  </Dialog>
);

export const AlertOpen = (
  <Alert open={maybeBool}>contenido</Alert>
);

export const MenuOpen = (
  <Menu open={maybeBool}>
    <MenuTrigger>x</MenuTrigger>
    <MenuContent>
      <MenuItem>a</MenuItem>
    </MenuContent>
  </Menu>
);

export const SidebarCollapsed = (
  <Sidebar collapsed={maybeBool}>
    <SidebarNav>
      <SidebarItem>i</SidebarItem>
    </SidebarNav>
  </Sidebar>
);

export const StepperActive = (
  <Stepper active={maybeNum}>
    <Step>a</Step>
    <Step>b</Step>
  </Stepper>
);

export const PaginationPage = (
  <Pagination page={maybeNum} totalPages={10} />
);

export const SliderOnValueChange = (
  <Slider onValueChange={maybeSliderFn} />
);

export const RatingReadOnly = (
  <Rating readOnly={maybeBool} />
);

export const TabsValue = (
  <Tabs value={maybeStr}>
    <TabsList>
      <TabsTrigger value="a">A</TabsTrigger>
    </TabsList>
    <TabsContent value="a">x</TabsContent>
  </Tabs>
);

export const ThemeToggleTheme = (
  <ThemeToggle theme={maybeTheme} />
);

// `href`: botón o enlace.
export const MenuItemUndef = (
  <Menu>
    <MenuTrigger>x</MenuTrigger>
    <MenuContent>
      <MenuItem href={undefined}>Acción</MenuItem>
    </MenuContent>
  </Menu>
);

export const MenuItemString = (
  <Menu>
    <MenuTrigger>x</MenuTrigger>
    <MenuContent>
      <MenuItem href="/perfil">Perfil</MenuItem>
    </MenuContent>
  </Menu>
);

export const SidebarItemUndef = (
  <Sidebar>
    <SidebarNav>
      <SidebarItem href={undefined}>Acción</SidebarItem>
    </SidebarNav>
  </Sidebar>
);

export const SidebarItemString = (
  <Sidebar>
    <SidebarNav>
      <SidebarItem href="/perfil">Perfil</SidebarItem>
    </SidebarNav>
  </Sidebar>
);

export const NavbarLogoUndef = (
  <NavbarLogo href={undefined}>Marca</NavbarLogo>
);

export const NavbarLogoString = (
  <NavbarLogo href="/">Marca</NavbarLogo>
);

export const ChipSelectableCond = (
  <Chip selectable={Math.random() > 0.5 ? false : undefined}>x</Chip>
);

export const ChipSelectableUndef = <Chip selectable={undefined}>x</Chip>;
