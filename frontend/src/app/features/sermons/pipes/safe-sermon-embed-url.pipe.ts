import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { isAllowedSermonEmbedUrl } from '../utils/sermon-format.util';

@Pipe({
  name: 'safeSermonEmbedUrl',
  standalone: true
})
export class SafeSermonEmbedUrlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(url: string | null | undefined): SafeResourceUrl | null {
    if (!url || !isAllowedSermonEmbedUrl(url)) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
