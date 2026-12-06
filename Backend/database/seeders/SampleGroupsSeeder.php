<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\ActivitySlot;
use App\Models\ActivitySubmission;
use App\Models\Announcement;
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
 * Private groups: Primary Host, Co-Host, Coach and Member (in a Unit), each with Units, activities,
 * graded submissions (with the Brain's sample analysis), announcements and history.
 * Public groups:  Primary Host, Co-Host, Coach and Member, each with activities, slots, a waitlist,
 * submissions in the Feed, Claps, Coach feedback and join requests.
 *
 * Everyone else in the groups is a sample person: a real row, but with a random password, so
 * nobody can log in as them. Running it again resets the same groups (same ids, same links),
 * so it never creates duplicates.
 */
class SampleGroupsSeeder extends Seeder
{
    private const ACLC = 'ACLC College of Sta. Maria';

    /** `you` in a creator or author field means the chosen account. */
    private const YOU = 'you';

    /**
     * The eight groups, in the order they show on the Groups page.
     * `your_role` is the role the chosen account gets. `primary_host` is null when that's you.
     * `members` is how many people from MEMBER_POOL join as Members.
     * `units` (private groups): each takes the next `members` Members in order, plus the named staff.
     * `you` puts the chosen account in that Unit too (as a Member, Co-Host or Coach).
     * `activities` (private): [title, method, goal, opens in N days, due in N days, results published, created by, approval].
     * `public_activities`: [title, questions, answer seconds, slots, opens in, due in, stage, created by]
     *   stage: published (in the Feed), locked, open, pending (waiting for a Host) or draft.
     * `announcements`: [author, Unit name or null for every Unit, text, pinned, days ago].
     */
    private const GROUPS = [
        [
            'name' => 'ACLC Speech Center',
            'tagline' => 'Year-round speaking practice for ACLC students.',
            'category' => 'Presentation skills',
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
            'activities' => [
                ['Informative speech', 'guided', 'visual', -32, -22, true, self::YOU, 'approved'],
                ['Solution pitch', 'guided', 'visual', -14, -5, false, self::YOU, 'approved'],
                ['Persuasive outline', 'guided', 'memorized', -3, 4, false, self::YOU, 'approved'],
                ['Practice question round', 'practice', null, -1, 6, false, self::YOU, 'approved'],
                ['Persuasive speech · Round 2', 'guided', 'memorized', 5, 9, false, self::YOU, 'approved'],
                ['Panel Q&A round', 'practice', null, 3, 8, false, 'Paolo Cruz', 'pending'],
            ],
            'announcements' => [
                [self::YOU, null, 'Final speeches are recorded on Friday. Practice as many times as you need, then submit your best take.', true, 2],
                ['Carlo Mendoza', 'BSIT 4-A', 'Reminder: Persuasive outline is due this week. Upload your script before you record.', false, 1],
                ['Andrea Lim', 'Speech Club Officers', 'Officers: the practice question round counts for the club ranking this month.', false, 4],
            ],
            'welcome' => true,
        ],
        [
            'name' => 'ACLC Debate Society',
            'tagline' => 'Parliamentary debate for the varsity team.',
            'category' => 'Debate',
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
            'unit_requests' => [['Nina Gomez', 'Varsity A'], ['Leo Santiago', 'Varsity B']],
            'activities' => [
                ['Rebuttal drill', 'practice', null, -20, -12, true, 'Carlo Mendoza', 'approved'],
                ['Constructive speech', 'guided', 'visual', -10, -2, false, 'Carlo Mendoza', 'approved'],
                ['Point of information round', 'practice', null, -2, 5, false, self::YOU, 'approved'],
                ['Reply speech', 'guided', 'memorized', 4, 10, false, 'Carlo Mendoza', 'approved'],
                ['Motion analysis', 'practice', null, 2, 7, false, 'Rina Villanueva', 'pending'],
            ],
            'announcements' => [
                ['Carlo Mendoza', null, 'Tryouts for the regional tournament are on the 20th. Every varsity member records a reply speech.', true, 3],
                [self::YOU, 'Varsity A', 'Point of information round is open. Keep each answer under a minute.', false, 1],
            ],
        ],
        [
            'name' => 'Bulacan Speakers Guild',
            'tagline' => 'Speakers from around Bulacan reviewing each other.',
            'category' => 'Public speaking',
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
            'activities' => [
                ['Saturday storytelling', 'guided', 'visual', -21, -14, true, 'Andrea Lim', 'approved'],
                ['Impromptu circle', 'practice', null, -9, -1, false, 'Andrea Lim', 'approved'],
                ['Toast practice', 'guided', 'memorized', -2, 5, false, 'Miguel Reyes', 'approved'],
                ['Elevator pitch round', 'practice', null, 3, 9, false, self::YOU, 'pending'],
            ],
            'announcements' => [
                ['Andrea Lim', null, 'Impromptu circle is closed. Coaches are grading this week.', false, 1],
            ],
        ],
        [
            'name' => 'ACLC Communication Arts',
            'tagline' => 'Oral communication, graded by unit.',
            'category' => 'Academic',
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
            'activities' => [
                ['Self-introduction speech', 'guided', 'visual', -40, -30, true, 'Maria Santos', 'approved'],
                ['Informative speech', 'guided', 'visual', -25, -15, true, 'Maria Santos', 'approved'],
                ['Solution pitch', 'guided', 'visual', -10, -2, false, 'Maria Santos', 'approved'],
                ['Persuasive outline', 'guided', 'memorized', -3, 4, false, 'Maria Santos', 'approved'],
                ['Practice question round', 'practice', null, -1, 6, false, 'Alex Reyes', 'approved'],
                ['Persuasive speech · Round 2', 'guided', 'memorized', 5, 9, false, 'Maria Santos', 'approved'],
            ],
            'announcements' => [
                ['Alex Reyes', 'BSIT 4-A', 'Reminder: Persuasive outline is due this week. Upload your script before you record your attempts.', false, 0],
                ['Maria Santos', null, 'Practice question round is open for all Units. Answer before the deadline.', true, 1],
            ],
        ],
        [
            'name' => 'Sta. Maria Open Mic',
            'tagline' => 'A weekly open mic for anyone who wants stage time.',
            'category' => 'Storytelling',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Open speaking nights for anyone in Sta. Maria. Take a slot and speak.',
            'your_role' => GroupMember::ROLE_PRIMARY_HOST,
            'primary_host' => null,
            'co_hosts' => ['Paolo Cruz'],
            'coaches' => ['Bea Santos'],
            'members' => 18,
            'join_requests' => [['Carla Diaz', 'I want stage time before my thesis defense.'], ['Ben Uy', 'Friend of Gab, joining for Storytelling Night.'], ['Joy Reyes', 'First time joining an open mic!'], ['Arvin Sy', null]],
            'public_activities' => [
                ['Persuasive Minute', ['Convince us to try one thing this week.'], 60, 8, -20, -12, 'published', 'Bea Santos'],
                ['Two truths and a talk', ['Two truths and one lie about your hometown.'], 120, 8, -14, -6, 'locked', 'Bea Santos'],
                ['Storytelling Night', ['Tell us about a small habit that changed your week.'], 300, 6, -4, 3, 'open', 'Bea Santos'],
                ['Lightning Talks', ['Teach us one thing you know well in two minutes.'], 120, 9, -1, 6, 'open', self::YOU],
                ['Impromptu Monday', ['What would you tell your first-year self?', 'What is a hard lesson you learned?', 'What is a moment you are proud of?'], 60, 8, 0, 9, 'pending', 'Bea Santos'],
            ],
            'welcome' => true,
        ],
        [
            'name' => 'Bulacan Open Mic',
            'tagline' => 'Monthly open mic with coach feedback on every slot.',
            'category' => 'Public speaking',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Monthly open mic for speakers across Bulacan, with coach feedback on every slot.',
            'your_role' => GroupMember::ROLE_CO_HOST,
            'primary_host' => 'Paolo Cruz',
            'co_hosts' => [],
            'coaches' => ['Miguel Reyes'],
            'members' => 14,
            'join_requests' => [['Lea Dizon', 'Practicing for job interviews.']],
            'public_activities' => [
                ['Hometown stories', ['What makes your hometown worth visiting?'], 120, 6, -18, -10, 'published', 'Miguel Reyes'],
                ['Debate warm-up', ['Should every student learn public speaking?'], 60, 6, -9, -1, 'locked', 'Miguel Reyes'],
                ['Story of a mentor', ['Tell us about someone who taught you something important.'], 180, 6, -2, 5, 'open', 'Miguel Reyes'],
                ['Pitch your hobby', ['Convince us to try your favorite hobby.'], 60, 6, 0, 8, 'pending', 'Miguel Reyes'],
            ],
        ],
        [
            'name' => 'Malolos Open Mic',
            'tagline' => 'Storytelling and impromptu nights in Malolos.',
            'category' => 'Storytelling',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Storytelling and impromptu nights in Malolos.',
            'your_role' => GroupMember::ROLE_COACH,
            'primary_host' => 'Paolo Cruz',
            'co_hosts' => ['Andrea Lim'],
            'coaches' => [],
            'members' => 10,
            'public_activities' => [
                ['Persuasive Minute', ['Convince us to try one thing this week.'], 60, 5, -16, -8, 'published', self::YOU],
                ['Storytelling Night', ['A small habit that changed your week.'], 300, 5, -5, 2, 'open', self::YOU],
                ['Impromptu Monday', ['What would you tell your first-year self?', 'What is a hard lesson you learned?'], 60, 5, 0, 9, 'pending', self::YOU],
                ['Poetry & Spoken Word', ['Perform an original piece about home.'], 240, 5, 0, 14, 'draft', self::YOU],
            ],
        ],
        [
            'name' => 'Open Mic Mondays',
            'tagline' => 'One prompt, five minutes, every Monday.',
            'category' => 'Public speaking',
            'privacy' => Group::PRIVACY_PUBLIC,
            'kind' => Group::KIND_COMMUNITY,
            'organization' => null,
            'description' => 'Every Monday night: one prompt, five minutes, open to everyone.',
            'your_role' => GroupMember::ROLE_MEMBER,
            'primary_host' => 'Paolo Cruz',
            'co_hosts' => ['Carlo Mendoza'],
            'coaches' => ['Rina Villanueva'],
            'members' => 18,
            'public_activities' => [
                ['Two truths and a talk', ['Two truths and one lie about your hometown.'], 120, 8, -30, -22, 'published', 'Rina Villanueva'],
                ['Persuasive Minute', ['Convince us to try one thing this week.'], 60, 8, -16, -9, 'published', 'Rina Villanueva'],
                ['Storytelling Night', ['Tell us about a time a stranger changed your day.'], 300, 6, -4, 2, 'open', 'Rina Villanueva'],
                ['Lightning Talks', ['Teach us one thing you know well in two minutes.'], 120, 9, -1, 6, 'open', 'Rina Villanueva'],
                ['Poetry & Spoken Word', ['Perform an original piece about home.'], 240, 6, 4, 12, 'scheduled', 'Rina Villanueva'],
            ],
            // You haven't agreed yet, so the welcome screen shows the first time you open it.
            'welcome' => 'unagreed',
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

    /** Sample Coach feedback, picked in turn. */
    private const FEEDBACK = [
        'Strong opening and clear structure. Slow down in the middle and cut the fillers before your conclusion.',
        'Your energy carries the whole speech. Add one concrete example per point so each one sticks.',
        'Great hook. You rushed the turning point; pause there and let it land before you move on.',
        'Clear and well paced. End on one clear takeaway instead of a recap.',
        'Good content, but your voice stays flat. Lift your pitch on the key lines.',
    ];

    private const TRANSCRIPT = [
        [0, 'Good evening, everyone. How many of you checked your phone before breakfast today?'],
        [14, 'For me it was, um, forty times, and half of that was my notes app.'],
        [41, 'So I tried something simple: a paper card in my pocket, and, like, it changed my mornings.'],
        [72, 'Here is what happened in the first week, and why I think you should try it too.'],
        [118, 'Try it for one week. Thank you.'],
    ];

    private User $you;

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

        $this->you = $you;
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
            'tagline' => $sample['tagline'],
            'description' => $sample['description'],
            'category' => $sample['category'],
            'privacy' => $sample['privacy'],
            'kind' => $sample['kind'],
            'organization' => $sample['organization'],
            'status' => Group::STATUS_ACTIVE,
        ]);
        $group->forceFill([
            'settings' => null,
            'welcome' => $this->welcome($sample),
            'invite_link_active' => true,
            'deletion_requested_at' => null,
            'profile_updated_at' => now()->subDays(37),
            'welcome_updated_at' => isset($sample['welcome']) ? now()->subDays(21) : null,
            'access_updated_at' => now()->subDays(40),
        ])->save();

        $group->members()->delete();
        $group->transfers()->delete();
        $group->announcements()->delete();

        // The Primary Host started the group a month before you joined (or it's you, starting it).
        $startedAt = $sample['primary_host'] ? $youJoinedAt->subDays(30) : $youJoinedAt;

        $yours = $this->addMember($group, $you, $sample['your_role'], $youJoinedAt);
        $yours->forceFill(['welcome_agreed_at' => ($sample['welcome'] ?? null) === 'unagreed' ? null : $youJoinedAt])->save();

        if ($sample['primary_host']) {
            $this->addMember($group, $this->samplePerson($sample['primary_host'], true), GroupMember::ROLE_PRIMARY_HOST, $startedAt);
        }

        $people = [
            ...array_map(fn ($name) => [$name, GroupMember::ROLE_CO_HOST], $sample['co_hosts']),
            ...array_map(fn ($name) => [$name, GroupMember::ROLE_COACH], $sample['coaches']),
            ...array_map(fn ($name) => [$name, GroupMember::ROLE_MEMBER], array_slice(self::MEMBER_POOL, 0, $sample['members'])),
        ];

        $memberships = [];

        foreach ($people as $order => [$name, $role]) {
            $memberships[$name] = $this->addMember($group, $this->samplePerson($name, $role !== GroupMember::ROLE_MEMBER), $role, $startedAt->addDays($order + 1));
        }

        $group->forceFill(['profile_updated_by' => $group->primaryHostMembership()->first()->user_id])->save();

        $this->seedUnits($group, $sample, $memberships, $group->membershipOf($you));
        $this->seedRequests($group, $sample);
        $this->seedHistory($group, $you, $sample);

        if ($group->isPublic()) {
            $this->seedPublicActivities($group, $sample);
        } else {
            $this->seedActivities($group, $sample);
            $this->seedAnnouncements($group, $sample);
        }
    }

    /** The welcome screen: on for the groups that ask for one. */
    private function welcome(array $sample): ?array
    {
        if (! isset($sample['welcome'])) {
            return null;
        }

        return [
            'enabled' => true,
            'title' => "Welcome to {$sample['name']}",
            'message' => $sample['privacy'] === Group::PRIVACY_PUBLIC
                ? 'Glad you’re here! Each week our Coach posts a new activity. Join it to take a slot, record your answer, and clap for others once submissions are published. Your Coach’s feedback is private to you.'
                : 'You’ve been added to your Unit. Check Activities for your assignments, practice as many times as you need, and submit your best attempt before the deadline. Coaches review every submission.',
            'rules' => [
                ['id' => 'rule-1', 'text' => 'Be kind. Keep every comment respectful.'],
                ['id' => 'rule-2', 'text' => 'Speak in your own words. AI drafts are for feedback only.'],
                ['id' => 'rule-3', 'text' => 'Meet deadlines. Activities lock at the due time.'],
                ['id' => 'rule-4', 'text' => 'Recordings stay inside the group. Don’t share them outside.'],
            ],
            'mustAgree' => true,
            'reagreeOnChange' => true,
        ];
    }

    /**
     * Private groups: activities for every Unit, with submissions from the Unit's Members. Past activities are
     * graded (all of them once results are published) by the Unit's Coach; open ones have AI-scored takes.
     */
    private function seedActivities(Group $group, array $sample): void
    {
        mt_srand($group->id);
        $keep = [];
        // Times are picked in Manila time (7 AM and 11:59 PM there), then saved in UTC like every other date.
        $now = CarbonImmutable::now(config('khameo.timezone'));
        $units = $group->units()->with(['members.user', 'staff.user'])->get();
        $yourMembership = $group->membershipOf($this->you);
        $feedback = 0;

        foreach ($sample['activities'] ?? [] as [$title, $method, $goal, $opensIn, $dueIn, $published, $creator, $approval]) {
            // Reused by title, so its id (and link) stays the same when the seeder runs again.
            $activity = $group->activities()->firstOrNew(['title' => $title]);
            $activity->fill([
                'instructions' => 'Record your take in Khameo before the due date. Only your submitted take is evaluated.',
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
            $activity->forceFill([
                'created_by' => $this->personId($creator),
                'approval' => $approval,
                'review_note' => null,
                'reviewed_by' => null,
                'reviewed_at' => null,
                'cancelled_at' => null,
                'slot_count' => null,
                'results_published_at' => null,
            ])->save();
            $activity->submissions()->delete();
            $keep[] = $activity->id;

            // A Coach's activity goes to the Units they coach; everything else to every Unit.
            $forUnits = $approval === Activity::APPROVAL_PENDING
                ? $units->filter(fn (Unit $unit) => $unit->staff->contains(fn ($staff) => $staff->user_id === $this->personId($creator)))->whenEmpty(fn () => $units)
                : $units;
            $activity->units()->sync($forUnits->mapWithKeys(fn (Unit $unit) => [$unit->id => ['results_published_at' => $published ? $now->addDays($dueIn + 2)->utc() : null]]));

            if ($opensIn > 0 || $approval !== Activity::APPROVAL_APPROVED) {
                continue;
            }

            $past = $dueIn < 0;

            foreach ($forUnits as $unit) {
                $grader = $unit->staff->firstWhere('role', GroupMember::ROLE_COACH)?->user_id ?? $group->primaryHostMembership()->first()->user_id;

                foreach ($unit->members as $member) {
                    $isYou = $member->id === $yourMembership->id;
                    // You submit to everything that has opened; others: most past activities, about half of open ones.
                    if (! $isYou && mt_rand(1, 100) > ($past ? 90 : 45)) {
                        continue;
                    }

                    $graded = $past && ($published || mt_rand(1, 100) <= 70);
                    $analysis = $this->analysis($activity);
                    $aiScore = $this->weightedPillars($analysis['pillars']);
                    $scores = null;
                    $final = null;

                    if ($graded) {
                        $scores = collect($analysis['pillars'])->map(fn ($score) => min(100, max(40, $score + mt_rand(-3, 5))))->all();
                        $scores['visual-aids'] = mt_rand(70, 95);
                        $final = $this->finalScore($scores);
                    }

                    $activity->submissions()->create([
                        'unit_id' => $unit->id,
                        'group_member_id' => $member->id,
                        'attempt' => 1,
                        'status' => ActivitySubmission::STATUS_SCORED,
                        'ai_score' => $aiScore,
                        'analysis' => $analysis,
                        'final_score' => $final,
                        'scores' => $scores,
                        'notes' => $graded ? [['time' => 14, 'text' => 'Drop the filler here.'], ['time' => 72, 'text' => 'Good transition.']] : null,
                        'feedback' => $graded ? self::FEEDBACK[$feedback++ % count(self::FEEDBACK)] : null,
                        'graded_by' => $graded ? $grader : null,
                        'graded_at' => $graded ? $now->addDays($dueIn + 1)->utc() : null,
                        'submitted_at' => $now->addDays(mt_rand($opensIn, min($dueIn, 0)))->setTime(mt_rand(8, 21), mt_rand(0, 59))->utc(),
                    ]);
                }
            }
        }

        $group->activities()->whereNotIn('id', $keep)->delete();
    }

    /**
     * Public groups: activities with slots (and a waitlist when full), submissions from slot holders,
     * Coach feedback, and Claps once published.
     */
    private function seedPublicActivities(Group $group, array $sample): void
    {
        mt_srand($group->id);
        $keep = [];
        $now = CarbonImmutable::now(config('khameo.timezone'));
        $members = $group->members()->where('role', GroupMember::ROLE_MEMBER)->with('user')->orderBy('id')->get();
        $yourMembership = $group->membershipOf($this->you);
        $feedback = 0;

        foreach ($sample['public_activities'] as $index => [$title, $questions, $answerSeconds, $slots, $opensIn, $dueIn, $stage, $creator]) {
            $activity = $group->activities()->firstOrNew(['title' => $title]);
            $activity->fill([
                'instructions' => null,
                'time_limit_minutes' => (int) ceil(count($questions) * ($answerSeconds + 15) / 60),
                'delivery_method' => Activity::METHOD_PRACTICE,
                'delivery_goal' => null,
                'material_provider' => null,
                'topic' => null,
                'questions' => $questions,
                'criteria' => ['pillars' => [], 'custom' => []],
                'opens_at' => $now->addDays($opensIn)->setTime(18, 0)->utc(),
                'due_at' => $now->addDays($dueIn)->setTime(23, 59)->utc(),
                'attempts' => 3,
                'notify' => null,
                'slot_count' => $slots,
                'waitlist_enabled' => true,
                'think_seconds' => 15,
                'answer_seconds' => $answerSeconds,
            ]);
            $activity->forceFill([
                'created_by' => $this->personId($creator),
                'approval' => match ($stage) {
                    'pending' => Activity::APPROVAL_PENDING,
                    'draft' => Activity::APPROVAL_DRAFT,
                    default => Activity::APPROVAL_APPROVED,
                },
                'review_note' => null,
                'cancelled_at' => null,
                'results_published_at' => $stage === 'published' ? $now->addDays($dueIn + 1)->utc() : null,
            ])->save();
            $activity->submissions()->delete();
            $activity->slots()->delete();
            $activity->watchers()->detach();
            $keep[] = $activity->id;

            if (in_array($stage, ['pending', 'draft'], true)) {
                continue;
            }

            if ($stage === 'scheduled') {
                // You asked to be told when it opens.
                if ($yourMembership->role === GroupMember::ROLE_MEMBER) {
                    $activity->watchers()->attach($this->you->id);
                }

                continue;
            }

            // Who joined: a rotating set of Members (you too when you're a Member), then the waitlist.
            $joiners = $members->slice($index % 3)->values()->take($stage === 'open' ? $slots + 2 : $slots);
            if ($yourMembership->role === GroupMember::ROLE_MEMBER && ! $joiners->contains('id', $yourMembership->id)) {
                $joiners->prepend($yourMembership);
                $joiners = $joiners->take($stage === 'open' ? $slots + 2 : $slots);
            }

            foreach ($joiners->values() as $position => $member) {
                $holdsSlot = $position < $slots;
                $isYou = $member->id === $yourMembership->id;
                $slot = $activity->slots()->create([
                    'group_member_id' => $member->id,
                    'slot_number' => $holdsSlot ? $position + 1 : null,
                    'attempts_used' => 0,
                    'joined_at' => $now->addDays($opensIn)->addHours(2 + $position)->utc(),
                ]);

                if (! $holdsSlot) {
                    continue;
                }

                // Closed activities: most slot holders submitted. Open ones: about half so far (not you, so you can still record).
                $submits = $stage === 'open' ? (! $isYou && mt_rand(1, 100) <= 50) : mt_rand(1, 100) <= 90 || $isYou;
                if (! $submits) {
                    $slot->update(['attempts_used' => $stage === 'open' && mt_rand(0, 1) ? 1 : 0]);

                    continue;
                }

                $slot->update(['attempts_used' => mt_rand(1, 3)]);
                $hasFeedback = $stage !== 'open' || mt_rand(1, 100) <= 40;
                $submission = $activity->submissions()->create([
                    'unit_id' => null,
                    'group_member_id' => $member->id,
                    'attempt' => 1,
                    'status' => ActivitySubmission::STATUS_SCORED,
                    'analysis' => ['prompt' => $questions[0], 'duration_seconds' => max(30, $answerSeconds - mt_rand(0, 40)) * count($questions)],
                    'feedback' => $hasFeedback ? self::FEEDBACK[$feedback++ % count(self::FEEDBACK)] : null,
                    'feedback_by' => $hasFeedback ? $this->personId($creator) : null,
                    'feedback_at' => $hasFeedback ? $now->addDays(min($dueIn, 0))->utc() : null,
                    'submitted_at' => $now->addDays($opensIn)->addHours(mt_rand(5, 40))->utc(),
                ]);

                if ($stage === 'published') {
                    $submission->clappers()->sync($members->shuffle()->take(mt_rand(2, 9))->pluck('user_id')->all());
                }
            }
        }

        $group->activities()->whereNotIn('id', $keep)->delete();
    }

    /** Private groups' announcements, newest first. */
    private function seedAnnouncements(Group $group, array $sample): void
    {
        $members = $group->members()->where('role', GroupMember::ROLE_MEMBER)->pluck('user_id');

        foreach ($sample['announcements'] ?? [] as [$author, $unitName, $text, $pinned, $daysAgo]) {
            $announcement = $group->announcements()->create(['author_id' => $this->personId($author), 'body' => $text, 'pinned' => $pinned]);
            $announcement->forceFill(['created_at' => now()->subDays($daysAgo)->subHours(2)])->save();

            if ($unitName) {
                $announcement->units()->sync($group->units()->where('name', $unitName)->pluck('id'));
            }

            // Most Members have seen it.
            $readers = $members->shuffle()->take((int) ceil($members->count() * 0.8));
            DB::table('announcement_reads')->insert($readers->map(fn ($userId) => ['announcement_id' => $announcement->id, 'user_id' => $userId, 'read_at' => now()])->all());
        }
    }

    /** The Brain's analysis of one take: pillar and factor scores, a transcript, delivery numbers and the prompt. */
    private function analysis(Activity $activity): array
    {
        $pillars = [
            'content' => mt_rand(64, 94),
            'delivery' => mt_rand(58, 90),
            'structure' => mt_rand(62, 92),
            'engagement' => mt_rand(64, 95),
        ];
        $factors = [];

        foreach (self::defaultCriteria()['pillars'] as $pillar) {
            foreach ($pillar['factors'] as $factor) {
                $factors[$factor['id']] = min(100, max(40, $pillars[$pillar['id']] + mt_rand(-14, 10)));
            }
        }

        $wpm = mt_rand(118, 172);
        $fillers = mt_rand(1, 9);
        $duration = mt_rand(150, 300);

        return [
            'pillars' => $pillars,
            'factors' => $factors,
            'prompt' => $activity->questions[0] ?? 'Deliver your speech with your slides.',
            'duration_seconds' => $duration,
            'transcript' => array_map(fn ($line) => ['time' => $line[0], 'text' => $line[1]], self::TRANSCRIPT),
            'telemetry' => [
                ['label' => 'Pace', 'value' => "{$wpm} wpm", 'note' => 'Target 130–160', 'warn' => $wpm < 130 || $wpm > 160],
                ['label' => 'Filler words', 'value' => (string) $fillers, 'note' => round($fillers / ($duration / 60), 1).' per minute', 'warn' => $fillers > 5],
                ['label' => 'Long pauses', 'value' => (string) mt_rand(0, 3), 'note' => 'Over 2.5 seconds', 'warn' => false],
                ['label' => 'Speaking time', 'value' => sprintf('%d:%02d', intdiv($duration, 60), $duration % 60), 'note' => 'Limit 5:00', 'warn' => false],
            ],
        ];
    }

    /** The AI draft: the pillars' weighted average (custom criteria have no AI score). */
    private function weightedPillars(array $pillars): int
    {
        $weights = ['content' => 30, 'delivery' => 20, 'structure' => 25, 'engagement' => 15];

        return (int) round(array_sum(array_map(fn ($id) => $pillars[$id] * $weights[$id], array_keys($weights))) / array_sum($weights));
    }

    /** The final score from the grader's scores, weighted like the default criteria (same as GradingController). */
    private function finalScore(array $scores): int
    {
        $weights = ['content' => 30, 'delivery' => 20, 'structure' => 25, 'engagement' => 15, 'visual-aids' => 10];

        return (int) round(array_sum(array_map(fn ($id) => $scores[$id] * $weights[$id], array_keys($weights))) / 100);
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

        foreach ($sample['join_requests'] ?? [] as $index => [$name, $message]) {
            $group->joinRequests()->create(['user_id' => $this->samplePerson($name)->id, 'status' => GroupJoinRequest::STATUS_PENDING, 'message' => $message])
                ->forceFill(['created_at' => now()->subHours(1 + $index * 4)])->save();
        }
    }

    /** History lines, so Recent changes and All history have something to show. */
    private function seedHistory(Group $group, User $you, array $sample): void
    {
        $group->events()->delete();
        $host = $sample['primary_host'] ? $this->samplePerson($sample['primary_host']) : $you;

        $lines = [
            [60, $host, GroupEvent::TYPE_SETTINGS, 'Created the group', $group->name, $group->path(), null],
            [40, $host, GroupEvent::TYPE_SETTINGS, 'Changed access settings', null, null, null],
            [37, $host, GroupEvent::TYPE_SETTINGS, 'Updated the group profile', null, null, null],
        ];

        foreach ($group->units()->get() as $index => $unit) {
            $lines[] = [58 - $index, $host, GroupEvent::TYPE_MEMBERS, 'Created Unit', $unit->name, $group->path("units/{$unit->id}"), null];
        }

        foreach ($sample['co_hosts'] as $index => $name) {
            $lines[] = [30 - $index, $host, GroupEvent::TYPE_MEMBERS, 'Approved', $name, $group->path('members'), ' as Co-Host'];
        }

        foreach (array_merge($sample['activities'] ?? [], $sample['public_activities'] ?? []) as $index => $activity) {
            $lines[] = [max(0, 25 - $index * 4), $host, GroupEvent::TYPE_ACTIVITIES, 'Published', $activity[0], $group->path('activities'), null];
        }

        $lines[] = [2, null, GroupEvent::TYPE_ACTIVITIES, 'Locked', $sample['activities'][1][0] ?? $sample['public_activities'][1][0], $group->path('activities'), ' at the deadline'];

        foreach ($lines as [$daysAgo, $actor, $type, $action, $label, $path, $detail]) {
            $group->record($actor, $type, $action, $label, $path, $detail)
                ->forceFill(['created_at' => now()->subDays($daysAgo)->subMinutes(mt_rand(0, 600))])->save();
        }
    }

    private function addMember(Group $group, User $user, string $role, CarbonImmutable $joinedAt): GroupMember
    {
        return $group->members()->create([
            'user_id' => $user->id,
            'role' => $role,
            'status' => GroupMember::STATUS_ACTIVE,
            'joined_at' => $joinedAt,
            'welcome_agreed_at' => $joinedAt,
        ]);
    }

    /** The user id of a sample person, or yours for `you`. */
    private function personId(string $name): int
    {
        return $name === self::YOU ? $this->you->id : $this->samplePerson($name)->id;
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
     * Hosts and Coaches are verified Hosts (they can take over a group).
     */
    private function samplePerson(string $name, bool $host = false): User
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

        if ($host && $user->host_status !== User::HOST_VERIFIED) {
            $user->forceFill(['host_status' => User::HOST_VERIFIED])->save();
        }

        return $user;
    }
}
