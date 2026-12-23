/**
 * Un proyecto que usa la librería con `skipLibCheck: false`: TypeScript mira también por dentro los `.d.ts` de
 * `dist/`, y falla si uno se contradice o importa algo que no se puede encontrar.
 *
 * Solo se miran los que se importan aquí: las familias de varias piezas y los que dependen de hooks o de otros
 * componentes.
 */
import {
  type AlertProps,
  type ButtonProps,
  type DialogProps,
  type StepProps,
  type StepperProps,
  type ThemeToggleProps,
  type TooltipProps,
  Alert,
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  Step,
  Stepper,
  ThemeToggle,
  Tooltip,
} from "reactigoded";

declare const _alertProps: AlertProps;
declare const _buttonProps: ButtonProps;
declare const _dialogProps: DialogProps;
declare const _stepProps: StepProps;
declare const _stepperProps: StepperProps;
declare const _themeToggleProps: ThemeToggleProps;
declare const _tooltipProps: TooltipProps;

export function ConsumerApp(): React.ReactElement {
  return (
    <>
      <Alert>Hello</Alert>
      <Button>Click</Button>
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>content</DialogContent>
      </Dialog>
      <AlertDialog>
        <AlertDialogContent>
          <AlertDialogClose>Cancel</AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>
      <Stepper>
        <Step />
      </Stepper>
      <ThemeToggle />
      <Tooltip content="hint">
        <span>target</span>
      </Tooltip>
    </>
  );
}

export type {
  _alertProps,
  _buttonProps,
  _dialogProps,
  _stepProps,
  _stepperProps,
  _themeToggleProps,
  _tooltipProps,
};
