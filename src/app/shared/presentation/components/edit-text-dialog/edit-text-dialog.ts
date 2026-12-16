import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, Observable } from 'rxjs';
import { BaseForm } from '../../base-form';

/** What the dialog asks for; texts are already translated. */
export interface EditTextData {
  title: string;
  label: string;
  value: string;
  maxLength: number;
  hint?: string;
}

/**
 * Corrects one required text (a name, a description). Closes with the trimmed text, or with nothing when cancelled
 * or left unchanged. A text of only spaces is blank, like the backend's `@NotBlank`.
 */
@Component({
  selector: 'app-edit-text-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <form [formGroup]="textForm" (ngSubmit)="onSave()" novalidate>
      <mat-dialog-content>
        <mat-form-field appearance="outline">
          <mat-label>{{ data.label }}</mat-label>
          <input matInput formControlName="text" [maxlength]="data.maxLength" />
          @if (data.hint) {
            <mat-hint>{{ data.hint }}</mat-hint>
          }
          @if (isInvalidControl(textForm, 'text')) {
            <mat-error>{{ errorMessageForControl(textForm, 'text') }}</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="onCancel()">{{ 'common.cancel' | translate }}</button>
        <button mat-flat-button type="submit">{{ 'common.saveChanges' | translate }}</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field { width: 100%; }
  `,
})
export class EditTextDialog extends BaseForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject<MatDialogRef<EditTextDialog, string>>(MatDialogRef);
  readonly data = inject<EditTextData>(MAT_DIALOG_DATA);

  readonly textForm = this.formBuilder.group({
    text: this.formBuilder.nonNullable.control(this.data.value, [
      Validators.required,
      Validators.maxLength(this.data.maxLength),
    ]),
  });

  /** Opens the dialog and emits once, only with a changed text. */
  static edit(dialog: MatDialog, data: EditTextData): Observable<string> {
    return dialog
      .open<EditTextDialog, EditTextData, string>(EditTextDialog, { data, width: '480px' })
      .afterClosed()
      .pipe(filter((text): text is string => typeof text === 'string'));
  }

  onSave(): void {
    const control = this.textForm.controls.text;
    // Validate what will be sent: without the spaces around it (only spaces is blank).
    const text = control.value.trim();
    control.setValue(text);
    if (this.textForm.invalid) {
      this.textForm.markAllAsTouched();
      return;
    }
    this.dialogRef.close(text === this.data.value.trim() ? undefined : text);
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
