<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Turns on row level security for every table in the public schema on Supabase (PostgreSQL).
 *
 * No policies are added, so Supabase's Data API (the anon and authenticated keys) can't read or change any
 * table. Laravel connects as the table owner, so its queries are not affected. Does nothing on SQLite or MySQL.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->setRowLevelSecurity('enable');
    }

    public function down(): void
    {
        $this->setRowLevelSecurity('disable');
    }

    private function setRowLevelSecurity(string $action): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $tables = DB::select("select tablename from pg_tables where schemaname = 'public'");

        foreach ($tables as $table) {
            DB::statement(sprintf('alter table public."%s" %s row level security', $table->tablename, $action));
        }
    }
};