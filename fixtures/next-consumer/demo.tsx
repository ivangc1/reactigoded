import Link from "next/link";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, Alert, AlertDialog, AlertDialogBody, AlertDialogClose,
  AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTrigger, Avatar, AvatarGroup, Badge, Breadcrumb,
  BreadcrumbItem, Button, Card, CardBody, CardHeader, Checkbox, Chip, Dialog, DialogBody, DialogClose, DialogContent,
  DialogFooter, DialogHeader, DialogTrigger, Divider, ErrorText, HelperText, IconButton, Input, InputAddon, InputGroup,
  Label, Menu, MenuContent, MenuGroup, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Navbar, NavbarActions,
  NavbarLink, NavbarLogo, NavbarNav, NativeSelect, Pagination, Progress, Radio, Rating, Sidebar, SidebarFooter,
  SidebarHeader, SidebarItem, SidebarLabel, SidebarNav, SidebarToggle, Skeleton, Slider, Spinner, Step, Stepper,
  Switch, Table,
  TableBody, TableCell, TableHead, TableHeaderCell, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Textarea,
  ThemeToggle, Timeline, TimelineItem, ToastProvider, Tooltip,
} from "reactigoded";

/** El mismo JSX en una página de servidor y en otra de cliente: tiene que dar el mismo DOM. */
export function Demo() {
  return (
    <ToastProvider>
      <Navbar aria-label="Principal">
        <NavbarLogo href="/">Casa</NavbarLogo>
        <NavbarNav aria-label="Secciones">
          <NavbarLink href="/a" active>Uno</NavbarLink>
          <NavbarLink href="/b">Dos</NavbarLink>
          <NavbarLink asChild><Link href="/c">Tres</Link></NavbarLink>
        </NavbarNav>
        <NavbarActions><ThemeToggle /></NavbarActions>
      </Navbar>
      <Sidebar aria-label="Lateral">
        <SidebarHeader>Menú</SidebarHeader>
        <SidebarNav aria-label="Lateral">
          <SidebarLabel>Cosas</SidebarLabel>
          <SidebarItem href="/x" icon={<i>x</i>}>Equis</SidebarItem>
          <SidebarItem asChild icon={<i>y</i>}><Link href="/y">Y griega</Link></SidebarItem>
        </SidebarNav>
        <SidebarFooter><SidebarToggle /></SidebarFooter>
      </Sidebar>
      <main>
        <Breadcrumb>
          <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
          <BreadcrumbItem asChild><Link href="/b">Libros</Link></BreadcrumbItem>
          <BreadcrumbItem active>Este</BreadcrumbItem>
        </Breadcrumb>
        <Stepper active={1}><Step>Datos</Step><><Step>Pago</Step><Step>Fin</Step></></Stepper>
        <Accordion type="single" defaultValue="a">
          <AccordionItem value="a"><AccordionTrigger>A</AccordionTrigger><AccordionContent>contenido A</AccordionContent></AccordionItem>
          <AccordionItem value="b"><AccordionTrigger>B</AccordionTrigger><AccordionContent>contenido B</AccordionContent></AccordionItem>
        </Accordion>
        <Tabs defaultValue="1">
          <TabsList aria-label="Pestañas"><TabsTrigger value="1">Una</TabsTrigger><TabsTrigger value="2">Otra</TabsTrigger></TabsList>
          <TabsContent value="1">panel 1</TabsContent>
          <TabsContent value="2">panel 2</TabsContent>
        </Tabs>
        <Dialog>
          <DialogTrigger asChild><Button variant="brand">Abrir</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><h2>Título</h2><DialogClose /></DialogHeader>
            <DialogBody>Cuerpo</DialogBody>
            <DialogFooter><DialogClose asChild><Button>Vale</Button></DialogClose></DialogFooter>
          </DialogContent>
        </Dialog>
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="danger">Borrar</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>¿Borrar?</AlertDialogHeader>
            <AlertDialogBody>No se puede deshacer.</AlertDialogBody>
            <AlertDialogFooter><AlertDialogClose asChild><Button>No</Button></AlertDialogClose></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Menu>
          <MenuTrigger asChild><Button>Menú</Button></MenuTrigger>
          <MenuContent>
            <MenuGroup><MenuLabel>Grupo</MenuLabel><MenuItem>Uno</MenuItem><MenuItem href="/z">Enlace</MenuItem></MenuGroup>
            <MenuSeparator /><MenuItem variant="danger">Borrar</MenuItem>
          </MenuContent>
        </Menu>
        <Tooltip content="Ayuda"><Button>Con ayuda</Button></Tooltip>
        <Tooltip content="Icono"><IconButton aria-label="Buscar">b</IconButton></Tooltip>
        <Button asChild><a href="/alta">Crear cuenta</a></Button>
        <Button asChild disabled><a href="/pago">Pagar</a></Button>
        <IconButton asChild aria-label="Perfil"><a href="/perfil">p</a></IconButton>
        <Card variant="brand"><CardHeader>Card</CardHeader><CardBody>Cuerpo</CardBody></Card>
        <Card asChild interactive><a href="/curso"><CardBody>Curso</CardBody></a></Card>
        <Alert variant="success" title="Bien" dismissible>Hecho</Alert>
        <AvatarGroup><Avatar initials="AB" /><Avatar initials="CD" /><Avatar initials="EF" /></AvatarGroup>
        <Badge variant="info">Nuevo</Badge><Chip>Chip</Chip><Divider>o</Divider>
        <Label htmlFor="n">Nombre</Label><Input id="n" name="n" /><HelperText>Ayuda</HelperText><ErrorText>Mal</ErrorText>
        <InputGroup><InputAddon>€</InputAddon><Input aria-label="Precio" /></InputGroup>
        <Textarea aria-label="Notas" /><NativeSelect aria-label="País"><option>ES</option></NativeSelect>
        <Checkbox>Acepto</Checkbox><Radio name="r">Uno</Radio><Switch>Avisos</Switch>
        <Slider aria-label="Volumen" defaultValue={30} /><Rating defaultValue={3} /><Progress value={40} aria-label="Carga" />
        <Pagination defaultPage={2} totalPages={5} />
        <Skeleton /><Spinner />
        <Table><TableHead><TableRow><TableHeaderCell>A</TableHeaderCell></TableRow></TableHead><TableBody><TableRow><TableCell>1</TableCell></TableRow></TableBody></Table>
        <Timeline><TimelineItem>algo</TimelineItem></Timeline>
      </main>
    </ToastProvider>
  );
}
