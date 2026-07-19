"use client";

import * as React from "react";
import {
  Credenza,
  CredenzaBody,
  CredenzaClose,
  CredenzaContent,
  CredenzaDescription,
  CredenzaFooter,
  CredenzaHeader,
  CredenzaTitle,
} from "@/components/ui/credenza";
import { Button } from "@/components/ui/button";

interface ConfirmationModalProps {
  open: boolean; // Whether modal is visible
  onConfirm: () => void; // Called when user confirms exit
  onCancel: () => void; // Called when user cancels exit
}

export const ConfirmationModal = ({
  open,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) => {
  return (
    <Credenza open={open} onOpenChange={(val) => !val && onCancel()}>
      <CredenzaContent className="sm:max-w-lg">
        <CredenzaHeader>
          <CredenzaTitle>Unsaved Changes</CredenzaTitle>
          <CredenzaDescription>
            You have unsaved changes. Are you sure you want to exit without
            saving?
          </CredenzaDescription>
        </CredenzaHeader>

        <CredenzaBody>
          Please confirm if you want to leave and lose unsaved work.
        </CredenzaBody>

        <CredenzaFooter className="flex justify-end gap-2">
          <CredenzaClose asChild>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </CredenzaClose>

          <Button variant="destructive" onClick={onConfirm}>
            Exit Without Saving
          </Button>
        </CredenzaFooter>
      </CredenzaContent>
    </Credenza>
  );
};
