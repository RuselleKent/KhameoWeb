<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

/**
 * Makes the codes people type to join a group or a Unit, like "K7RM-Q4TX".
 * Codes are unique across groups and Units, so one code always points to one place.
 */
class InviteCodeService
{
    // No 0/O or 1/I/L, so codes are easy to read out loud and type.
    private const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    public function generate(): string
    {
        do {
            $code = $this->randomPart().'-'.$this->randomPart();
        } while ($this->isTaken($code));

        return $code;
    }

    private function randomPart(): string
    {
        $part = '';

        for ($i = 0; $i < 4; $i++) {
            $part .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
        }

        return $part;
    }

    private function isTaken(string $code): bool
    {
        return DB::table('groups')->where('invite_code', $code)->exists()
            || DB::table('units')->where('code', $code)->exists();
    }
}