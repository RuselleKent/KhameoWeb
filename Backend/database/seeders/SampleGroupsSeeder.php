<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupJoinRequest;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Puts ONE existing account into eight sample groups, one for every role view, so every Groups page
 * reads real rows from the database. Sign up and finish onboarding in the app first. The only change to
 * the account itself: it becomes a verified Host, since it's the Primary Host of two groups.
 *
 *   php artisan db:seed --class=SampleGroupsSeeder
 *
 * Private groups: Primary Host, Co-Host, Coach and Member (in a Unit). Their Units, and for
 * ACLC Speech Center some pending join requests and history, are made too.
 * Public groups:  Primary Host, Co-Host, Coach and Member.
 *
 * Everyone else in the groups is a sample person: a real row, but with a random password, so
 * nobody can log in as them. Running it again resets the same groups (same ids, same links),
 * so it never creates duplicates.
 */
class SampleGroupsSeeder extends Seeder
{
    private const ACLC = 'ACLC College of Sta. Maria';

    /**
     * The eight groups, in the order they show on the Groups page.
     * `your_role` is the role the chosen account gets. `primary_host` is null when that's you.
     * `members` is how many people from MEMBER_POOL join as Members.
     * `units` (private groups): each takes the next `members` Members in order, plus the named staff.
     * `you` puts the chosen account in that Unit too (as a Member, Co-Host or Coach).
     */
    private const GROUPS = [
        [
            'name' => 'ACLC Speech Center',
            'privacy' => Group::PRIVACY_PRIVATE,
            'kind' => Group::KIND_SCHOOL,
            'organization' => self::ACLC,
            'description' => 'The speech and debate home of ACLC College of Sta. Maria. Weekly practice, '
                .'coached feedback and class activities for every unit.',
            'your_role' => GroupMember::ROLE_PRIMARY_HOST,
            'primary_host' => null,
            'co_hosts' => ['Carlo Mendoza', 'Andrea Lim'],
            'coaches' => ['Paolo Cruz', 'Bea Santos', 'Miguel Reyes'],
            'members' => 22,
            'units' => [
                ['name' => 'BSIT 4-A', 'description' => 'Fourth-year IT, Section A.', 'members' => 9, 'staff' => ['Carlo Mendoza', 'Paolo Cruz']],
                ['name' => 'BSCS 4-B', 'description' => 'Fourth-year CS, Section B.', 'members' => 8, 'staff' => ['Carlo Mendoza', 'Bea Santos']],
                ['name' => 'Speech Club Officers', 'description' => 'Year-round practice for the club officers.', 'members' => 5, 'staff' => ['Andrea Lim', 'Miguel Reyes']],
            ],
            // People waiting for you: with the group's code (staff), and with a Unit's code.
            'staff_requests' => ['Mark Javier', 'Ana Villareal'],
            'unit_requests' => [['Nina Gomez', 'BSIT 4-A'], ['Leo Santiago', 'BSCS 4-B']],
            // [title, method, goal, opens in N days, due in N days, results published]. Negative = in the past.
            'activities' => [
                ['Informative speech', 'guided', 'visual', -32, -22, true],
                ['Solution pitch', 'guided', 'visual', -14, -5, false],
                ['Persuasive outline', 'guided', 'memorized', -3, 4, false],
                ['Practice question round', 'practice', null, -1, 6, false],
                ['Persuasive speech · Round 2', 'guided', 'memorized', 5, 9, false],
            ],
        ],
        [
            'name' => 'ACLC Debate Society',
            'privacy' => Group::PRIVACY_PRIVATE,
            'kind' => Group::KIND_SCHOOL,
            'organization' => self::ACLC,
            'description' => 'Parliamentary debate practice and rebuttal rounds for the varsity team.',
            'your_role' => GroupMember::ROLE_CO_HOST,
            'primary_host' => 'Carlo Mendoza',
            'co_hosts' => [],
            'coaches' => ['Rina Villanueva', 'Bea Santos'],
            'members' => 16,
            'units' => [
                ['name' => 'Varsity A', 'description' => null, 'members' => 8, 'staff' => ['Rina Villanueva'], 'you' => true],
                ['name' => 'Varsity B', 'description' => null, 'members' => 8, 'staff' => ['Bea Santos'], 'you' => true],
            ],
        ],
        [
            'name' => 'Bulacan Speakers Guild',
            'privacy' => Group::PRIVACY_PRIVATE,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'A small guild of speakers from around Bulacan who review each other’s recordings.',
            'your_role' => GroupMember::ROLE_COACH,
            'primary_host' => 'Andrea Lim',
            'co_hosts' => ['Miguel Reyes'],
            'coaches' => [],
            'members' => 12,
            'units' => [
                ['name' => 'Saturday Circle', 'description' => null, 'members' => 12, 'staff' => ['Miguel Reyes'], 'you' => true],
            ],
        ],
        [
            'name' => 'ACLC Communication Arts',
            'privacy' => Group::PRIVACY_PRIVATE,
            'kind' => Group::KIND_SCHOOL,
            'organization' => self::ACLC,
            'description' => 'Oral communication class: speeches, pitches and question rounds, graded by unit.',
            'your_role' => GroupMember::ROLE_MEMBER,
            'primary_host' => 'Maria Santos',
            'co_hosts' => ['Alex Reyes'],
            'coaches' => ['Rina Villanueva'],
            'members' => 20,
            'units' => [
                ['name' => 'BSIT 4-A', 'description' => null, 'members' => 10, 'staff' => ['Alex Reyes', 'Rina Villanueva'], 'you' => true],
                ['name' => 'BSCS 4-B', 'description' => null, 'members' => 10, 'staff' => ['Alex Reyes', 'Rina Villanueva']],
            ],
        ],
        [
            'name' => 'Sta. Maria Open Mic',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Open speaking nights for anyone in Sta. Maria. Take a slot and speak.',
            'your_role' => GroupMember::ROLE_PRIMARY_HOST,
            'primary_host' => null,
            'co_hosts' => ['Paolo Cruz'],
            'coaches' => ['Bea Santos'],
            'members' => 18,
        ],
        [
            'name' => 'Bulacan Open Mic',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Monthly open mic for speakers across Bulacan, with coach feedback on every slot.',
            'your_role' => GroupMember::ROLE_CO_HOST,
            'primary_host' => 'Paolo Cruz',
            'co_hosts' => [],
            'coaches' => ['Miguel Reyes'],
            'members' => 14,
        ],
        [
            'name' => 'Malolos Open Mic',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Storytelling and impromptu nights in Malolos.',
            'your_role' => GroupMember::ROLE_COACH,
            'primary_host' => 'Paolo Cruz',
            'co_hosts' => ['Andrea Lim'],
            'coaches' => [],
            'members' => 10,
        ],
        [
            'name' => 'Open Mic Mondays',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Every Monday night: one prompt, five minutes, open to everyone.',
            'your_role' => GroupMember::ROLE_MEMBER,
            'primary_host' => 'Paolo Cruz',
            'co_hosts' => ['Carlo Mendoza'],
            'coaches' => ['Rina Villanueva'],
            'members' => 18,
        ],
    ];

    /** Sample people who join groups as Members. Hosts and Coaches above are never in this list. */
    private const MEMBER_POOL = [
        'Aira Dela Cruz', 'Joshua Bautista', 'Kyla Garcia', 'Nathan Villanueva', 'Sofia Ramos',
        'Gabriel Torres', 'Patricia Flores', 'Ethan Aquino', 'Hannah Castillo', 'Liam Navarro',
        'Chloe Mercado', 'Adrian Pascual', 'Mika Fernandez', 'Rafael Domingo', 'Isabel Gonzales',
        'Daniel Ocampo', 'Janine Salazar', 'Marco Valdez', 'Trisha Morales', 'Kevin Javier',
        'Angela Rivera', 'Jerome Soriano',
    ];

    public function run(): void
    {
        $email = env('SEED_USER_EMAIL') ?: $this->command->ask('Email of the account to put in the sample groups');
        $you = User::where('email', trim((string) $email))->first();

        if (! $you) {
            $this->command->error("No account with the email \"{$email}\". Sign up in the app first, then run this again.");

            return;
        }

        $existing = $this->existingGroupsOf($you);

        if ($existing->isNotEmpty() && ! $this->command->confirm("{$email} is already in the sample groups. Reset them?", true)) {
            $this->command->warn('Nothing changed.');

            return;
        }

        $total = count(self::GROUPS);

        // A Primary Host is a verified Host (it's also what shows "Create group").
        $you->forceFill(['host_status' => User::HOST_VERIFIED])->save();

        DB::transaction(function () use ($you, $existing, $total) {
            foreach (self::GROUPS as $index => $sample) {
                // The first group gets the latest joined_at, so the Groups page keeps this order.
                $youJoinedAt = CarbonImmutable::now()->subDays(60)->addDays($total - $index);

                $this->seedGroup($sample, $you, $existing->get($sample['name']), $youJoinedAt);
            }
        });

        $this->command->info("{$email} is now in {$total} sample groups, one for every role. Refresh Groups to see them.");
    }

    /**
     * Creates or resets one group with you and its sample people. Reuses the existing row when
     * resetting, so the group keeps its id (and its /groups/{id} link).
     */
    private function seedGroup(array $sample, User $you, ?Group $existing, CarbonImmutable $youJoinedAt): void
    {
        $group = $existing ?? new Group;
        $group->fill([
            'name' => $sample['name'],
            'description' => $sample['description'],
            'privacy' => $sample['privacy'],
            'kind' => $sample['kind'],
            'organization' => $sample['organization'],
            'status' => Group::STATUS_ACTIVE,
        ])->save();

        $group->members()->delete();

        // The Primary Host started the group a month before you joined (or it's you, starting it).
        $startedAt = $sample['primary_host'] ? $youJoinedAt->subDays(30) : $youJoinedAt;

        $this->addMember($group, $you, $sample['your_role'], $youJoinedAt);

        if ($sample['primary_host']) {
            $this->addMember($group, $this->samplePerson($sample['primary_host']), GroupMember::ROLE_PRIMARY_HOST, $startedAt);
        }

        $people = [
            ...array_map(fn ($name) => [$name, GroupMember::ROLE_CO_HOST], $sample['co_hosts']),
            ...array_map(fn ($name) => [$name, GroupMember::ROLE_COACH], $sample['coaches']),
            ...array_map(fn ($name) => [$name, GroupMember::ROLE_MEMBER], array_slice(self::MEMBER_POOL, 0, $sample['members'])),
        ];

        $memberships = [];

        foreach ($people as $order => [$name, $role]) {
            $memberships[$name] = $this->addMember($group, $this->samplePerson($name), $role, $startedAt->addDays($order + 1));
        }

        $this->seedUnits($group, $sample, $memberships, $group->membershipOf($you));
        $this->seedRequests($group, $sample);
        $this->seedHistory($group, $you, $sample);
        $this->seedActivities($group, $you, $sample);
    }

    /**
     * Sample activities for every Unit, with submissions from the sample Members. Past activities get
     * final scores (all of them once results are published); open ones get a few AI-scored takes.
     */
    private function seedActivities(Group $group, User $you, array $sample): void
    {
        mt_srand($group->id);
        $keep = [];
        // Times are picked in Manila time (11:59 PM there), then saved in UTC like every other date.
        $now = CarbonImmutable::now(config('khameo.timezone'));

        $units = $group->units()->with('members')->get();

        foreach ($sample['activities'] ?? [] as [$title, $method, $goal, $opensIn, $dueIn, $published]) {
            // Reused by title, so its id (and link) stays the same when the seeder runs again.
            $activity = $group->activities()->firstOrNew(['title' => $title]);
            $activity->fill([
                'instructions' => 'Record one take in Khameo before the due date. Only your submitted take is evaluated.',
                'time_limit_minutes' => 5,
                'delivery_method' => $method,
                'delivery_goal' => $goal,
                'material_provider' => $method === Activity::METHOD_GUIDED ? Activity::PROVIDER_MEMBERS : null,
                'topic' => $method === Activity::METHOD_PRACTICE ? 'Campus life' : null,
                'questions' => $method === Activity::METHOD_PRACTICE ? ['What would you change about our campus, and why?'] : null,
                'criteria' => self::defaultCriteria(),
                'opens_at' => $now->addDays($opensIn)->setTime(7, 0)->utc(),
                'due_at' => $now->addDays($dueIn)->setTime(23, 59)->utc(),
                'attempts' => 2,
                'notify' => ['1 hour before'],
            ]);
            $activity->created_by = $you->id;
            $activity->cancelled_at = null;
            $activity->save();
            $activity->submissions()->delete();
            $keep[] = $activity->id;
            $activity->units()->sync($units->mapWithKeys(fn (Unit $unit) => [$unit->id => ['results_published_at' => $published ? now()->addDays($dueIn + 1) : null]]));

            if ($opensIn > 0) {
                continue;
            }

            $past = $dueIn < 0;

            foreach ($units as $unit) {
                foreach ($unit->members as $member) {
                    // Past activities: most members submitted. Open ones: about half so far.
                    if (mt_rand(1, 100) > ($past ? 90 : 45)) {
                        continue;
                    }

                    $aiScore = mt_rand(62, 95);
                    $graded = $past && ($published || mt_rand(1, 100) <= 70);

                    $activity->submissions()->create([
                        'unit_id' => $unit->id,
                        'group_member_id' => $member->id,
                        'attempt' => 1,
                        'status' => ActivitySubmission::STATUS_SCORED,
                        'ai_score' => $aiScore,
                        'final_score' => $graded ? min(100, $aiScore + mt_rand(-3, 4)) : null,
                        'graded_by' => $graded ? $you->id : null,
                        'graded_at' => $graded ? now()->addDays($dueIn + 1) : null,
                        'submitted_at' => $now->addDays(mt_rand($opensIn, min($dueIn, 0)))->setTime(mt_rand(8, 21), mt_rand(0, 59))->utc(),
                    ]);
                }
            }
        }

        $group->activities()->whereNotIn('id', $keep)->delete();
    }

    /** The default rubric: the four pillars and their factors (same as the wizard's defaults). */
    public static function defaultCriteria(): array
    {
        $pillar = fn (string $id, string $name, int $weight, array $factors) => [
            'id' => $id,
            'name' => $name,
            'weight' => $weight,
            'factors' => array_map(fn ($factor) => ['id' => $factor[0], 'name' => $factor[1], 'description' => null, 'weight' => $factor[2], 'on' => $factor[2] > 0], $factors),
        ];

        return [
            'pillars' => [
                $pillar('content', 'Content', 30, [['topic', 'Topic & Audience Alignment', 20], ['depth', 'Depth & Conceptual Accuracy', 35], ['evidence', 'Supporting Evidence & Examples', 25], ['clarity', 'Core & Message Clarity', 20]]),
                $pillar('delivery', 'Delivery', 20, [['pace', 'Speaking Pace (WPM)', 20], ['filler', 'Filler Word Density', 20], ['pauses', 'Unplanned Pauses & Hesitations', 20], ['vocal', 'Vocal Variety & Pitch Modulation', 20], ['enunciation', 'Speech Clarity & Enunciation', 20]]),
                $pillar('structure', 'Structure', 25, [['intro', 'Introduction & Hook Execution', 25], ['flow', 'Logical Flow & Transitions', 25], ['conclusion', 'Conclusion & Call-to-Action', 25], ['time', 'Overall Time Management', 25]]),
                $pillar('engagement', 'Engagement', 15, [['energy', 'Energy & Enthusiasm', 34], ['questions', 'Audience Prompts & Questions', 33], ['stories', 'Stories & Relatable Examples', 33]]),
            ],
            'custom' => [
                ['id' => 'visual-aids', 'name' => 'Use of visual aids', 'description' => 'Slides are clear, readable, and support the argument.', 'weight' => 10],
            ],
        ];
    }

    /**
     * Makes the group's Units (reusing them by name, so their ids and codes stay) and puts people in them.
     *
     * @param  array<string, GroupMember>  $memberships  sample people's memberships, by name
     */
    private function seedUnits(Group $group, array $sample, array $memberships, GroupMember $yours): void
    {
        $keep = [];
        $memberNames = array_slice(self::MEMBER_POOL, 0, $sample['members']);
        $next = 0;

        foreach ($sample['units'] ?? [] as $config) {
            $unit = $group->units()->firstOrNew(['name' => $config['name']]);
            $unit->fill(['description' => $config['description'], 'status' => Unit::STATUS_ACTIVE])->save();
            $keep[] = $unit->id;

            $people = array_map(fn ($name) => $memberships[$name]->id, [
                ...array_slice($memberNames, $next, $config['members']),
                ...$config['staff'],
            ]);
            $next += $config['members'];

            if ($config['you'] ?? false) {
                $people[] = $yours->id;
            }

            $unit->people()->sync($people);
        }

        $group->units()->whereNotIn('id', $keep)->delete();
    }

    /** Pending join requests from sample people who aren't in the group yet. */
    private function seedRequests(Group $group, array $sample): void
    {
        $group->joinRequests()->delete();

        foreach ($sample['staff_requests'] ?? [] as $index => $name) {
            $group->joinRequests()->create(['user_id' => $this->samplePerson($name)->id, 'status' => GroupJoinRequest::STATUS_PENDING])
                ->forceFill(['created_at' => now()->subHours(3 + $index * 20)])->save();
        }

        foreach ($sample['unit_requests'] ?? [] as $index => [$name, $unitName]) {
            $unit = $group->units()->where('name', $unitName)->firstOrFail();
            $group->joinRequests()->create(['user_id' => $this->samplePerson($name)->id, 'unit_id' => $unit->id, 'status' => GroupJoinRequest::STATUS_PENDING])
                ->forceFill(['created_at' => now()->subHours(1 + $index * 26)])->save();
        }
    }

    /** A few history lines, so Recent changes and History have something to show. */
    private function seedHistory(Group $group, User $you, array $sample): void
    {
        $group->events()->delete();

        if ($sample['your_role'] !== GroupMember::ROLE_PRIMARY_HOST) {
            return;
        }

        $group->record($you, GroupEvent::TYPE_SETTINGS, 'Created the group', $group->name, $group->path())
            ->forceFill(['created_at' => now()->subDays(60)])->save();

        foreach ($group->units()->get() as $index => $unit) {
            $group->record($you, GroupEvent::TYPE_MEMBERS, 'Created Unit', $unit->name, $group->path("units/{$unit->id}"))
                ->forceFill(['created_at' => now()->subDays(58 - $index)])->save();
        }
    }

    private function addMember(Group $group, User $user, string $role, CarbonImmutable $joinedAt): GroupMember
    {
        return $group->members()->create([
            'user_id' => $user->id,
            'role' => $role,
            'status' => GroupMember::STATUS_ACTIVE,
            'joined_at' => $joinedAt,
        ]);
    }

    /** The sample groups this account is already in, keyed by name. */
    private function existingGroupsOf(User $you): Collection
    {
        return Group::whereIn('name', array_column(self::GROUPS, 'name'))
            ->whereHas('members', fn ($query) => $query->where('user_id', $you->id))
            ->get()
            ->keyBy('name');
    }

    /**
     * A sample person, made once and reused on later runs. Verified and onboarded so they
     * behave like real members, but with a random password, so nobody can log in as them.
     */
    private function samplePerson(string $name): User
    {
        $email = Str::slug($name, '.').'@sample.khameo.test';

        $user = User::firstOrCreate(['email' => $email], [
            'name' => $name,
            'password' => Str::random(40),
            'terms_accepted_at' => now(),
        ]);

        if ($user->wasRecentlyCreated) {
            $user->forceFill(['email_verified_at' => now(), 'onboarded_at' => now()])->save();
        }

        return $user;
    }
}
