<?php

namespace App\Services;

use ZipArchive;

/**
 * Counts the slides in an uploaded .pptx, or the pages in a .pdf, so the activity wizard can show
 * "14 slides" and split them into sections. Returns null when the file can't be read.
 */
class SlideCounter
{
    public const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

    public const PDF = 'application/pdf';

    public function count(string $absolutePath, string $mimeType): ?int
    {
        return match ($mimeType) {
            self::PPTX => $this->pptxSlides($absolutePath),
            self::PDF => $this->pdfPages($absolutePath),
            default => null,
        };
    }

    /** A .pptx is a zip with one ppt/slides/slideN.xml per slide. */
    private function pptxSlides(string $path): ?int
    {
        if (! class_exists(ZipArchive::class)) {
            return null;
        }

        $zip = new ZipArchive;

        if ($zip->open($path) !== true) {
            return null;
        }

        $slides = 0;

        for ($i = 0; $i < $zip->numFiles; $i++) {
            if (preg_match('#^ppt/slides/slide\d+\.xml$#', (string) $zip->getNameIndex($i))) {
                $slides++;
            }
        }

        $zip->close();

        return $slides ?: null;
    }

    /** Counts "/Type /Page" objects (not "/Pages"). Good enough for ordinary PDFs. */
    private function pdfPages(string $path): ?int
    {
        $content = @file_get_contents($path);

        if ($content === false) {
            return null;
        }

        $pages = preg_match_all('#/Type\s*/Page(?!s)#', $content);

        return $pages ?: null;
    }
}
