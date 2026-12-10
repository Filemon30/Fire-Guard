import { useEffect, useId, useMemo, useRef, useState } from "react";
import { LoaderCircle, UserRound } from "lucide-react";
import { useAdminConsole } from "@/providers/admin-context";
import type { Establishment } from "../../types";
import { createRegistrationDraft } from "../../utils/registration-draft";
import { canManageEstablishments } from "../../services/registration-inventory";
import { saveEstablishmentRegistration } from "../../services/registration";
import {
  firstInvalidStep,
  flowSteps,
  fullOwnerName,
  ownerAccountUsername,
  validateRegistrationStep,
  type RegistrationFlow,
} from "../../schemas/registration-schema";
import { registrationStep } from "../../registration-options";
import { useEstablishmentRegistration } from "../../hooks/use-establishment-registration";
import type { ConfirmChange } from "../building/floor-configuration";
import { OwnerInformationStep } from "./steps/owner-information";
import { EstablishmentInformationStep } from "./steps/establishment-information";
import { EstablishmentLocationStep } from "./steps/establishment-location";
import { AccountInformationStep } from "./steps/account-information";
import { ConfirmationStep } from "./steps/confirmation";
import { FloorConfiguration } from "../building/floor-configuration";
import { RegistrationHeader } from "./registration-header";
import { RegistrationStepper, registrationSteps } from "./registration-stepper";
import { RegistrationFooter, RegistrationWarningModal, type PendingRegistrationChange } from "./registration-footer";
import { RegistrationSuccess } from "./registration-success";
import styles from "./registration.module.css";

export function AddEstablishmentModal({
  establishment,
  ownerId,
  initialStep,
  onExit,
  onView,
  onReturn,
  title,
}: {
  establishment?: Establishment;
  ownerId?: string;
  initialStep?: number;
  onExit: () => void;
  onView: (id: string) => void;
  onReturn: () => void;
  title?: string;
}) {
  const { state, runtime, commitRegistry, actions } = useAdminConsole();
  const flow: RegistrationFlow = establishment
    ? "edit"
    : ownerId
      ? "establishment"
      : "owner";
  const { draft, dirty, patch } = useEstablishmentRegistration(() => {
    const base = createRegistrationDraft(establishment, state.owners ?? [], ownerId);
    return flow === "establishment"
      ? { ...base, ownerMode: "existing" as const, ownerId: base.ownerId || ownerId || "" }
      : base;
  });
  const steps = useMemo(() => flowSteps(flow), [flow]);
  const startingStep = initialStep !== undefined && steps.includes(initialStep) ? initialStep : steps[0];
  const [step, setStep] = useState(startingStep);
  const [reached, setReached] = useState(startingStep);
  const position = steps.indexOf(step);
  const [returnToReview, setReturnToReview] = useState(false);
  const [validated, setValidated] = useState(false);
  const [accountPassword, setAccountPassword] = useState("");
  const [accountPasswordConfirmation, setAccountPasswordConfirmation] = useState("");
  const [uploads, setUploads] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState<PendingRegistrationChange | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const savingRef = useRef(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const successTimer = useRef<number | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const warningButton = useRef<HTMLButtonElement>(null);
  const warningOrigin = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const id = establishment?.id;
  const credentials = { password: accountPassword, confirmation: accountPasswordConfirmation };
  const invalidStep = step === registrationStep.confirmation
    ? firstInvalidStep(draft, state, id, credentials, flow)
    : undefined;
  const validForSave = step === registrationStep.confirmation && invalidStep === undefined && !savedId;
  const isAdmin = canManageEstablishments(state.profile);
  const errors = validated ? validateRegistrationStep(step, draft, state, id, credentials) : {};
  const selectedOwner = state.owners?.find((item) => item.id === draft.ownerId);
  const owner = flow === "owner" ? draft.owner : selectedOwner;
  const saved = runtime.find((item) => item.id === savedId);
  const ownedDevices = useMemo(
    () => establishment
      ? state.devices.filter((device) => device.establishmentId === establishment.id)
      : [],
    [establishment, state.devices],
  );
  const heading = flow === "edit"
    ? "Edit Establishment"
    : title ?? (flow === "owner" ? "Add New Establishment Owner" : "Add New Establishment");
  const dialogMode = flow;
  const meta = registrationSteps[step];

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => {
      element?.close();
      window.clearTimeout(closeTimer.current);
      window.clearTimeout(successTimer.current);
    };
  }, []);

  useEffect(() => {
    content.current?.scrollTo({ top: 0 });
    const firstField = content.current?.querySelector<HTMLElement>(
      'input:not([type="hidden"]):not([readonly]):not([disabled]), select:not([disabled])',
    );
    (firstField ?? stepTitle.current)?.focus({ preventScroll: true });
  }, [step, saved?.id]);

  useEffect(() => {
    if (pending) warningButton.current?.focus();
  }, [pending]);

  useEffect(() => {
    if (!dirty || savedId) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, savedId]);

  function leave(destination: () => void) {
    if (closing) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(
      destination,
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170,
    );
  }

  function dismissWarning() {
    setPending(null);
    window.requestAnimationFrame(() =>
      (warningOrigin.current ?? stepTitle.current)?.focus({ preventScroll: true }),
    );
  }

  function warn(message: string, apply: () => void, label: string) {
    warningOrigin.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPending({ message, apply, label });
  }

  function requestExit() {
    if (savingRef.current || closing) return;
    window.clearTimeout(successTimer.current);
    if (pending) return dismissWarning();
    if (!savedId && (dirty || uploads.size)) {
      warn("Discard the unsaved establishment details?", () => leave(onExit), "Discard changes");
    } else {
      leave(onExit);
    }
  }

  const confirm: ConfirmChange = (message, apply) => warn(message, apply, "Continue");

  function changeStep(value: number) {
    if (!steps.includes(value)) return;
    setFailure("");
    setValidated(false);
    setStep(value);
  }

  function next() {
    const nextStep = steps[position + 1];
    if (nextStep === undefined) return;
    setFailure("");
    if (Object.keys(validateRegistrationStep(step, draft, state, id, credentials)).length) {
      setValidated(true);
      window.requestAnimationFrame(() => {
        const invalid = content.current?.querySelector<HTMLElement>(
          '[aria-invalid="true"], [data-validation-error]',
        );
        const target = invalid?.matches("input, select, button")
          ? invalid
          : invalid?.querySelector<HTMLElement>("input, select, button") ?? invalid;
        (invalid ?? stepTitle.current)?.scrollIntoView({ block: "center", behavior: "instant" });
        (target ?? stepTitle.current)?.focus({ preventScroll: true });
      });
      return;
    }
    setReached((value) => Math.max(value, nextStep));
    const review =
      returnToReview &&
      (firstInvalidStep(draft, state, id, credentials, flow) ?? registrationStep.confirmation) ===
        registrationStep.confirmation;
    setReturnToReview(false);
    changeStep(review ? registrationStep.confirmation : nextStep);
  }

  async function save() {
    if (savingRef.current || !validForSave || !isAdmin) return;
    savingRef.current = true;
    setSaving(true);
    setFailure("");
    const recordId = id ?? crypto.randomUUID();
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
      await commitRegistry((latest) =>
        saveEstablishmentRegistration(
          latest,
          draft,
          recordId,
          flow,
          new Date().toISOString(),
          credentials,
        ),
      );
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "The establishment could not be saved. Try again.",
      );
      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
    setAccountPassword("");
    setAccountPasswordConfirmation("");
    setSavedId(recordId);
    actions.onToast(
      flow === "edit"
        ? "Establishment information and layout updated."
        : "Establishment registered successfully.",
      "success",
    );
    if (flow !== "edit") successTimer.current = window.setTimeout(() => leave(onExit), 6000);
  }

  function onUploadBusy(floorId: string, busy: boolean) {
    setUploads((value) => {
      const next = new Set(value);
      if (busy) next.add(floorId);
      else next.delete(floorId);
      return next;
    });
  }

  return (
    <dialog
      ref={dialog}
      className={styles.registrationModal}
      aria-labelledby={titleId}
      data-closing={closing}
      onCancel={(event) => {
        event.preventDefault();
        requestExit();
      }}
    >
      <RegistrationHeader
        id={titleId}
        title={heading}
        mode={dialogMode}
        busy={saving || closing}
        onClose={requestExit}
      >
        {!saved && (
          <RegistrationStepper
            step={step}
            steps={steps}
            reached={reached}
            disabled={uploads.size > 0}
            footer={flow === "establishment" ? (
              <p className={styles.stepOwnerNote}>
                <UserRound size={14} aria-hidden="true" />
                <span>Establishment Owner:</span>
                <strong>{selectedOwner ? fullOwnerName(selectedOwner) : "Not available"}</strong>
              </p>
            ) : undefined}
            onSelect={(index) => {
              setReturnToReview(step === registrationStep.confirmation);
              changeStep(index);
            }}
          />
        )}
      </RegistrationHeader>
      {saved ? (
        <RegistrationSuccess
          record={saved}
          mode={dialogMode}
          heading={stepTitle}
          autoCloseSeconds={flow !== "edit" ? 6 : undefined}
          onView={() => {
            window.clearTimeout(successTimer.current);
            leave(() => onView(saved.id));
          }}
          onReturn={() => {
            window.clearTimeout(successTimer.current);
            leave(onReturn);
          }}
        />
      ) : (
        <>
          <div
            ref={content}
            className={styles.body}
            inert={Boolean(pending) || saving || closing}
            aria-busy={saving}
          >
            <section key={step} className={styles.stepContent} aria-label={meta.title}>
              <div className={styles.stepHeading}>
                <h2 ref={stepTitle} tabIndex={-1}>{meta.title}</h2>
                <p>{meta.description}</p>
              </div>
              {step === registrationStep.owner && flow === "owner" && (
                <OwnerInformationStep draft={draft} owner={owner} errors={errors} patch={patch} />
              )}
              {step === registrationStep.establishment && (
                <EstablishmentInformationStep draft={draft} errors={errors} patch={patch} />
              )}
              {step === registrationStep.layout && (
                <FloorConfiguration
                  draft={draft}
                  errors={errors}
                  patch={patch}
                  confirm={confirm}
                  onUploadBusy={onUploadBusy}
                  devices={ownedDevices}
                />
              )}
              {step === registrationStep.location && (
                <EstablishmentLocationStep draft={draft} errors={errors} patch={patch} />
              )}
              {step === registrationStep.account && (
                <AccountInformationStep
                  username={ownerAccountUsername(draft)}
                  errors={errors}
                  password={accountPassword}
                  confirmation={accountPasswordConfirmation}
                  onPasswordChange={(value) => {
                    setAccountPassword(value);
                    patch({ confirmed: false });
                  }}
                  onConfirmationChange={(value) => {
                    setAccountPasswordConfirmation(value);
                    patch({ confirmed: false });
                  }}
                  onUsernameChange={(accountUsername) => patch({ accountUsername })}
                />
              )}
              {step === registrationStep.confirmation && (
                <ConfirmationStep
                  draft={draft}
                  owner={owner}
                  ownerLocked={flow !== "owner"}
                  mode={flow}
                  confirmationError={errors.confirmed}
                  onConfirm={(confirmed) => patch({ confirmed })}
                  onEdit={(index) => {
                    setReturnToReview(true);
                    changeStep(index);
                  }}
                />
              )}
            </section>
          </div>
          <RegistrationFooter
            step={position}
            total={steps.length}
            saving={saving || closing}
            uploading={uploads.size > 0}
            editing={flow === "edit"}
            validForSave={validForSave && isAdmin}
            blocked={Boolean(pending)}
            onCancel={requestExit}
            onBack={() => changeStep(steps[position - 1])}
            onNext={next}
            onSave={() => void save()}
            error={
              failure ||
              (step === registrationStep.confirmation &&
              invalidStep !== undefined &&
              invalidStep !== registrationStep.confirmation
                ? `Review ${registrationSteps[invalidStep].title.toLowerCase()} before saving.`
                : validated && Object.keys(errors).length > 0
                  ? "Review the highlighted fields."
                  : "")
            }
          />
          {pending && (
            <RegistrationWarningModal
              warning={pending}
              warningButton={warningButton}
              onKeepEditing={dismissWarning}
              onConfirm={() => {
                pending.apply();
                setPending(null);
              }}
            />
          )}
        </>
      )}
      {saving && (
        <div
          className={styles.statusOverlay}
          role="alertdialog"
          aria-modal="true"
          aria-busy="true"
          aria-labelledby={`${titleId}-saving`}
        >
          <div className={styles.statusDialog}>
            <LoaderCircle size={30} className={`${styles.spin} ${styles.statusSpinner}`} aria-hidden="true" />
            <h2 id={`${titleId}-saving`}>
              {flow === "edit" ? "Saving establishment" : "Registering establishment"}
            </h2>
            <p>Please wait while the registry is updated.</p>
          </div>
        </div>
      )}
    </dialog>
  );
}
