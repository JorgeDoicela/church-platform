import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { isAllowedEmbedUrl } from '../utils/live-helpers.util';

@Pipe({
  name: 'safeEmbedUrl',
  standalone: true
})
export class SafeEmbedUrlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(url: string | null | undefined): SafeResourceUrl | null {
    if (!url || !isAllowedEmbedUrl(url)) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
