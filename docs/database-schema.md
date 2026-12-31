# Database Schema

PostgreSQL with Prisma. The table of typing attempts is `TypingSession`.

## Setup notes
- Add the `datasource` and `generator` blocks that `prisma init` creates for your Prisma version.
- Authentication fields and refresh-token storage are application-owned.
- Streaks and leaderboards are derived from `TypingSession`.

## Models
```prisma
enum TextType      { WORDS QUOTE CODE STORY BANGLA }
enum SessionSource { PRACTICE GAME DAILY RACE }
enum RaceStatus    { WAITING COUNTDOWN RACING FINISHED CLOSED }

model User {
  id        String   @id @default(cuid())
  name      String
  email     String   @unique
  username  String?  @unique
  timezone  String   @default("UTC")
  xp        Int      @default(0)
  isPublic  Boolean  @default(true)
  createdAt DateTime @default(now())
  passwordHash String?
  googleId     String? @unique

  sessions      TypingSession[]
  keyStats      KeyStat[]
  personalBests PersonalBest[]
  badges        UserBadge[]
  raceResults   RaceResult[]
}

model RefreshToken {
  id        String    @id @default(cuid())
  userId    String
  familyId  String
  tokenHash String    @unique
  expiresAt DateTime
  revokedAt DateTime?
  replacedBy String?
  createdAt DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, familyId])
  @@index([expiresAt])
}

model Text {
  id         String   @id @default(cuid())
  type       TextType
  language   String   @default("en")
  content    String
  difficulty Int      @default(1)

  sessions        TypingSession[]
  dailyChallenges DailyChallenge[]
  races           Race[]
}

model TypingSession {
  id          String        @id @default(cuid())
  userId      String
  textId      String?
  source      SessionSource
  mode        String        // e.g. "time:30:words"
  wpm         Float
  rawWpm      Float
  accuracy    Float
  consistency Float
  durationMs  Int
  verified    Boolean       @default(false)
  rankedDay   DateTime?     @db.Date // set only for the ranked daily attempt
  createdAt   DateTime      @default(now())
  guestClientId String? @unique

  user User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  text Text?         @relation(fields: [textId], references: [id])
  best PersonalBest?

  @@unique([userId, rankedDay])
  @@index([userId, createdAt])
  @@index([mode, verified, wpm])
}

model IssuedSession {
  id              String        @id
  userId          String?
  text            String
  source          SessionSource
  mode            String
  durationMs      Int
  targetWordCount Int?
  expiresAt       DateTime
  consumedAt      DateTime?
  resultId        String?       @unique
  result          Json?
  createdAt       DateTime      @default(now())

  user User? @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([expiresAt])
  @@index([userId])
}

model KeyStat {
  userId       String
  token        String // one key or a two-letter pair
  attempts     Int    @default(0)
  errors       Int    @default(0)
  totalDelayMs BigInt @default(0)
  user         User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, token])
}

Verified typing sessions atomically update `KeyStat` with attempts, errors,
and total delay. Errors remain attached to the expected key even when corrected
with backspace. The first keypress and delays over two seconds are excluded.

For weak-key scoring, `userAvgDelay` is the user's average delay across all
single keys, with a separate average across all pairs.

model PersonalBest {
  userId    String
  mode      String
  sessionId String @unique
  replay    Json   // timing of each typed character
  wpm       Float
  accuracy  Float   // timing of each typed character
  wpm       Float
  accuracy  Float   // timing of each typed character
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  session   TypingSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  @@id([userId, mode])
}

model DailyChallenge {
  date   DateTime @id @db.Date
  textId String
  text   Text     @relation(fields: [textId], references: [id])
}

model Badge {
  id    String      @id @default(cuid())
  name  String      @unique
  rule  Json
  users UserBadge[]
}

model UserBadge {
  userId   String
  badgeId  String
  earnedAt DateTime @default(now())
  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  badge    Badge    @relation(fields: [badgeId], references: [id], onDelete: Cascade)

  @@id([userId, badgeId])
}

model Race {
  id        String       @id @default(cuid())
  code      String       @unique
  textId    String
  status    RaceStatus   @default(WAITING)
  createdAt DateTime     @default(now())
  text      Text         @relation(fields: [textId], references: [id])
  results   RaceResult[]
}

model RaceResult {
  id        String  @id @default(cuid())
  raceId    String
  userId    String?
  guestName String?
  position  Int?    // null if not finished
  wpm       Float
  accuracy  Float
  race      Race    @relation(fields: [raceId], references: [id], onDelete: Cascade)
  user      User?   @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([raceId])
}
```
Deleting an account removes the user’s data. Past race results stay, with no link to the user.
