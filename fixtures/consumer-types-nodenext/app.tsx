import {
  AlertDialogContent,
  Button,
  FloatingTreeRoot,
  ThemeToggle,
  Toast,
  Tooltip,
  useTheme,
  type AlertDialogContentProps,
  type ButtonProps,
  type TooltipProps,
} from "reactigoded";

const buttonProps: ButtonProps = {
  children: "Guardar",
  variant: "brand",
};

const alertDialogProps: AlertDialogContentProps = {
  children: "Confirmar",
  closeOnBackdrop: false,
};

const tooltipProps: TooltipProps = {
  text: "Ayuda",
  children: <button type="button">?</button>,
};

export function App() {
  const { theme, setTheme } = useTheme();

  return (
    <FloatingTreeRoot>
      <Button {...buttonProps} onClick={() => setTheme("light")}>
        {theme}
      </Button>
      <AlertDialogContent {...alertDialogProps} />
      <Tooltip {...tooltipProps} />
      <ThemeToggle aria-label="Cambiar tema" />
      <Toast title="Guardado" />
    </FloatingTreeRoot>
  );
}
