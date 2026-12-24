CREATE TABLE "standings" (
	"team_id" integer PRIMARY KEY NOT NULL,
	"season" text NOT NULL,
	"full_name" text NOT NULL,
	"conference" text NOT NULL,
	"division" text,
	"conference_rank" integer NOT NULL,
	"division_rank" integer,
	"wildcard_rank" integer,
	"games_played" integer NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"ot_losses" integer,
	"points" integer,
	"win_pct" double precision NOT NULL,
	"games_behind" double precision,
	"scored_per_game" double precision,
	"allowed_per_game" double precision,
	"last_ten" jsonb,
	"streak" text,
	"home" jsonb,
	"away" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "away_standing" jsonb;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "home_standing" jsonb;--> statement-breakpoint
ALTER TABLE "standings" ADD CONSTRAINT "standings_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;