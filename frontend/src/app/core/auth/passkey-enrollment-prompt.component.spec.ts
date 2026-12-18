import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PasskeyEnrollmentPromptComponent } from './passkey-enrollment-prompt.component';

describe('PasskeyEnrollmentPromptComponent', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [PasskeyEnrollmentPromptComponent]
    });
    return TestBed.createComponent(PasskeyEnrollmentPromptComponent);
  };

  it('emite configure con el nombre del dispositivo al enviar el formulario', () => {
    const fixture = setup();
    const configured: string[] = [];
    fixture.componentInstance.configure.subscribe((name) => configured.push(name));
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#post-login-device-name') as HTMLInputElement;
    input.value = 'Laptop Oficina';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(configured).toEqual(['Laptop Oficina']);
  });

  it('emite remindLater y dismissForever desde sus acciones correspondientes', () => {
    const fixture = setup();
    let reminded = 0;
    let dismissed = 0;

    fixture.componentInstance.remindLater.subscribe(() => reminded++);
    fixture.componentInstance.dismissForever.subscribe(() => dismissed++);
    fixture.detectChanges();

    const laterBtn = fixture.nativeElement.querySelector('.prompt-actions .btn-secondary') as HTMLButtonElement;
    const dismissBtn = fixture.nativeElement.querySelector('.prompt-dismiss-link') as HTMLButtonElement;

    laterBtn.click();
    dismissBtn.click();

    expect(reminded).toBe(1);
    expect(dismissed).toBe(1);
  });

  it('muestra estado completado y emite finished al pulsar Continuar', () => {
    const fixture = setup();
    let finishedCount = 0;
    fixture.componentInstance.finished.subscribe(() => finishedCount++);
    fixture.componentRef.setInput('completed', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.prompt-success')).toBeTruthy();

    const continueBtn = fixture.nativeElement.querySelector('.prompt-actions .btn-primary') as HTMLButtonElement;
    continueBtn.click();

    expect(finishedCount).toBe(1);
  });
});
