import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { Partner } from '../../../domain/model/partner.entity';
import { PartnerDialogData, RegisterPartnerDialog } from './register-partner-dialog';

// The first test compiles the dialog with Material; with the full suite running in parallel it can pass 5 s.
describe('RegisterPartnerDialog', { timeout: 20_000 }, () => {
  let close: ReturnType<typeof vi.fn>;

  const open = (data: PartnerDialogData | null) => {
    close = vi.fn();
    TestBed.configureTestingModule({
      imports: [RegisterPartnerDialog],
      providers: [
        provideTranslateService({ lang: 'es' }),
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    });
    return TestBed.createComponent(RegisterPartnerDialog).componentInstance;
  };

  it('starts empty to register a new partner', () => {
    const dialog = open(null);
    expect(dialog.editing).toBe(false);
    expect(dialog.partnerForm.getRawValue()).toEqual({ fullName: '', role: '' });
  });

  it('opens with the partner to correct and closes with the trimmed values', () => {
    const dialog = open({ partner: new Partner({ id: 1, fullName: 'Roberto Salas', role: 'Gerente' }) });
    expect(dialog.editing).toBe(true);
    expect(dialog.partnerForm.getRawValue()).toEqual({ fullName: 'Roberto Salas', role: 'Gerente' });

    dialog.partnerForm.setValue({ fullName: ' Roberto Salas Lazo ', role: ' ' });
    dialog.onSave();

    expect(close).toHaveBeenCalledWith({ fullName: 'Roberto Salas Lazo', role: null });
  });

  it('does not close with a blank name', () => {
    const dialog = open({ partner: new Partner({ id: 1, fullName: 'Roberto Salas', role: null }) });
    dialog.partnerForm.controls.fullName.setValue('   ');
    dialog.onSave();
    expect(close).not.toHaveBeenCalled();
  });
});
