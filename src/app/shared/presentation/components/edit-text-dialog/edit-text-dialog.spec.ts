import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { EditTextData, EditTextDialog } from './edit-text-dialog';

// The first test compiles the dialog with Material; with the full suite running in parallel it can pass 5 s.
describe('EditTextDialog', { timeout: 20_000 }, () => {
  let close: ReturnType<typeof vi.fn>;

  const open = (data: EditTextData) => {
    close = vi.fn();
    TestBed.configureTestingModule({
      imports: [EditTextDialog],
      providers: [
        provideTranslateService({ lang: 'es' }),
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    });
    return TestBed.createComponent(EditTextDialog).componentInstance;
  };

  const data: EditTextData = { title: 'Editar', label: 'Nombre', value: 'Caja', maxLength: 10 };

  it('opens with the current text and closes with the new one trimmed', () => {
    const dialog = open(data);
    expect(dialog.textForm.controls.text.value).toBe('Caja');
    dialog.textForm.controls.text.setValue('  Caja chica ');
    dialog.onSave();
    expect(close).toHaveBeenCalledWith('Caja chica');
  });

  it('closes with nothing when the text did not change', () => {
    const dialog = open(data);
    dialog.textForm.controls.text.setValue(' Caja ');
    dialog.onSave();
    expect(close).toHaveBeenCalledWith(undefined);
  });

  it('stays open with a blank or too long text', () => {
    const dialog = open(data);
    dialog.textForm.controls.text.setValue('   ');
    dialog.onSave();
    dialog.textForm.controls.text.setValue('x'.repeat(11));
    dialog.onSave();
    expect(close).not.toHaveBeenCalled();
  });
});
