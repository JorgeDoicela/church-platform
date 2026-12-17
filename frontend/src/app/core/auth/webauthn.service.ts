import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, ProblemDetailsError } from './auth.models';
import { AuthService } from './auth.service';
import {
  PasskeyChallengeResponse,
  PasskeySummary,
  WebAuthnAssertionCredentialJson,
  WebAuthnAttestationCredentialJson,
  WebAuthnCreationOptionsJson,
  WebAuthnRequestOptionsJson
} from './passkey.models';

export interface PasskeyLoginParams {
  email?: string;
  mediation?: CredentialMediationRequirement;
  signal?: AbortSignal;
}

@Injectable({ providedIn: 'root' })
export class WebAuthnService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth/passkeys`;

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof PublicKeyCredential !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.credentials)
    );
  }

  async isPlatformAuthenticatorAvailable(): Promise<boolean> {
    if (!this.isSupported() || typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
      return false;
    }

    try {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      return false;
    }
  }

  async isConditionalMediationAvailable(): Promise<boolean> {
    if (!this.isSupported()) {
      return false;
    }

    const ctor = PublicKeyCredential as typeof PublicKeyCredential & {
      isConditionalMediationAvailable?: () => Promise<boolean>;
    };

    if (typeof ctor.isConditionalMediationAvailable !== 'function') {
      return false;
    }

    try {
      return await ctor.isConditionalMediationAvailable();
    } catch {
      return false;
    }
  }

  listPasskeys(): Observable<PasskeySummary[]> {
    return this.http.get<PasskeySummary[]>(this.baseUrl);
  }

  renamePasskey(passkeyId: string, deviceName: string): Observable<PasskeySummary> {
    return this.http.patch<PasskeySummary>(`${this.baseUrl}/${passkeyId}`, { deviceName });
  }

  deletePasskey(passkeyId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${passkeyId}`);
  }

  async registerPasskey(deviceName: string): Promise<PasskeySummary> {
    if (!this.isSupported()) {
      throw new Error('Este navegador no soporta autenticación biométrica ni llaves de acceso (WebAuthn).');
    }

    const challengeResponse = await firstValueFrom(
      this.http.post<PasskeyChallengeResponse<WebAuthnCreationOptionsJson>>(
        `${this.baseUrl}/register/options`,
        {}
      )
    );

    const publicKey = this.toCreationOptions(challengeResponse.options);

    let credential: Credential | null;
    try {
      credential = await navigator.credentials.create({ publicKey });
    } catch (error) {
      throw new Error(this.translateBrowserError(error, 'register'));
    }

    if (!(credential instanceof PublicKeyCredential)) {
      throw new Error('No se pudo crear la llave de acceso en este dispositivo.');
    }

    const attestationPayload = this.serializeAttestationCredential(credential);

    return firstValueFrom(
      this.http.post<PasskeySummary>(`${this.baseUrl}/register/verify`, {
        challengeId: challengeResponse.challengeId,
        deviceName: deviceName.trim() || this.suggestDeviceName(),
        credential: attestationPayload
      })
    );
  }

  async loginWithPasskey(params?: PasskeyLoginParams): Promise<AuthResponse> {
    if (!this.isSupported()) {
      throw new Error('Este navegador no soporta autenticación biométrica ni llaves de acceso (WebAuthn).');
    }

    const challengeResponse = await firstValueFrom(
      this.http.post<PasskeyChallengeResponse<WebAuthnRequestOptionsJson>>(
        `${this.baseUrl}/login/options`,
        { email: params?.email?.trim() || null }
      )
    );

    const publicKey = this.toRequestOptions(challengeResponse.options);

    let credential: Credential | null;
    try {
      credential = await navigator.credentials.get({
        publicKey,
        mediation: params?.mediation,
        signal: params?.signal
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      throw new Error(this.translateBrowserError(error, 'login'));
    }

    if (!(credential instanceof PublicKeyCredential)) {
      throw new Error('No se recibió una credencial biométrica válida.');
    }

    const assertionPayload = this.serializeAssertionCredential(credential);

    const authResponse = await firstValueFrom(
      this.http.post<AuthResponse>(`${this.baseUrl}/login/verify`, {
        challengeId: challengeResponse.challengeId,
        credential: assertionPayload
      })
    );

    this.authService.completeExternalLogin(authResponse);
    return authResponse;
  }

  suggestDeviceName(): string {
    if (typeof navigator === 'undefined') {
      return 'Dispositivo actual';
    }

    const ua = navigator.userAgent;
    const os = /Windows/i.test(ua)
      ? 'Windows Hello'
      : /iPhone/i.test(ua)
        ? 'iPhone (Face ID / Touch ID)'
        : /iPad/i.test(ua)
          ? 'iPad (Face ID / Touch ID)'
          : /Mac OS X|Macintosh/i.test(ua)
            ? 'Mac (Touch ID)'
            : /Android/i.test(ua)
              ? 'Android Biometría'
              : /Linux/i.test(ua)
                ? 'Linux'
                : 'Dispositivo';

    const browser = /Edg\//i.test(ua)
      ? 'Edge'
      : /Chrome\//i.test(ua)
        ? 'Chrome'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : /Safari\//i.test(ua)
            ? 'Safari'
            : '';

    return browser ? `${os} · ${browser}` : os;
  }

  extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    const problem = error as Partial<ProblemDetailsError> | null | undefined;
    if (problem?.detail) {
      return problem.detail;
    }

    return fallback;
  }

  private toCreationOptions(options: WebAuthnCreationOptionsJson): PublicKeyCredentialCreationOptions {
    return {
      rp: options.rp,
      user: {
        id: this.base64UrlToBuffer(options.user.id),
        name: options.user.name,
        displayName: options.user.displayName
      },
      challenge: this.base64UrlToBuffer(options.challenge),
      pubKeyCredParams: options.pubKeyCredParams,
      timeout: options.timeout,
      excludeCredentials: options.excludeCredentials?.map((item) => ({
        type: item.type,
        id: this.base64UrlToBuffer(item.id),
        transports: item.transports
      })),
      authenticatorSelection: options.authenticatorSelection,
      attestation: options.attestation
    };
  }

  private toRequestOptions(options: WebAuthnRequestOptionsJson): PublicKeyCredentialRequestOptions {
    return {
      challenge: this.base64UrlToBuffer(options.challenge),
      timeout: options.timeout,
      rpId: options.rpId,
      allowCredentials: options.allowCredentials?.map((item) => ({
        type: item.type,
        id: this.base64UrlToBuffer(item.id),
        transports: item.transports
      })),
      userVerification: options.userVerification
    };
  }

  private serializeAttestationCredential(credential: PublicKeyCredential): WebAuthnAttestationCredentialJson {
    const response = credential.response as AuthenticatorAttestationResponse;
    const transports = typeof response.getTransports === 'function' ? response.getTransports() : [];

    return {
      id: credential.id,
      rawId: this.bufferToBase64Url(credential.rawId),
      type: credential.type as PublicKeyCredentialType,
      response: {
        attestationObject: this.bufferToBase64Url(response.attestationObject),
        clientDataJSON: this.bufferToBase64Url(response.clientDataJSON),
        transports
      },
      clientExtensionResults: credential.getClientExtensionResults()
    };
  }

  private serializeAssertionCredential(credential: PublicKeyCredential): WebAuthnAssertionCredentialJson {
    const response = credential.response as AuthenticatorAssertionResponse;

    return {
      id: credential.id,
      rawId: this.bufferToBase64Url(credential.rawId),
      type: credential.type as PublicKeyCredentialType,
      response: {
        authenticatorData: this.bufferToBase64Url(response.authenticatorData),
        clientDataJSON: this.bufferToBase64Url(response.clientDataJSON),
        signature: this.bufferToBase64Url(response.signature),
        userHandle: response.userHandle ? this.bufferToBase64Url(response.userHandle) : null
      },
      clientExtensionResults: credential.getClientExtensionResults()
    };
  }

  private base64UrlToBuffer(base64Url: string): ArrayBuffer {
    const normalized = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const binary = window.atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  private bufferToBase64Url(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  private translateBrowserError(error: unknown, flow: 'register' | 'login'): string {
    if (!(error instanceof DOMException)) {
      return flow === 'register'
        ? 'No se pudo completar el registro biométrico.'
        : 'No se pudo completar el inicio de sesión biométrico.';
    }

    switch (error.name) {
      case 'NotAllowedError':
        return flow === 'register'
          ? 'Operación cancelada o tiempo agotado al verificar tu biometría.'
          : 'Autenticación cancelada o no se encontró una llave de acceso en este dispositivo.';
      case 'InvalidStateError':
        return 'Este dispositivo ya tiene una llave de acceso registrada para tu cuenta.';
      case 'SecurityError':
        return 'El origen actual no es seguro para WebAuthn. Usa localhost o HTTPS.';
      case 'NotSupportedError':
        return 'El autenticador de este dispositivo no cumple los requisitos de seguridad.';
      default:
        return flow === 'register'
          ? 'No se pudo registrar la llave de acceso en este dispositivo.'
          : 'No se pudo verificar la llave de acceso.';
    }
  }
}
