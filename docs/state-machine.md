# State Machines

Keep each machine in plain JavaScript (a reducer or Zustand store). Ignore events that are not valid for the current state.

## 1. Typing session
```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Loading : select mode
  Loading --> Ready : text received
  Loading --> Error : request failed
  Error --> Loading : retry
  Ready --> Typing : first keypress
  Typing --> Finished : time up or text done
  Typing --> Ready : restart (same text)
  Typing --> Idle : leave page
  Finished --> Saving : submit
  Saving --> Result : saved
  Saving --> Result : failed, queued locally
  Result --> Loading : next test or drill
```
Rules: the timer starts on the first keypress. Metrics show in Result even if saving fails. Restart clears keystrokes; a ranked daily attempt cannot be restarted as ranked.

## 2. Live race room (server is the authority)
```mermaid
stateDiagram-v2
  [*] --> Waiting
  Waiting --> Countdown : host starts, 2+ players
  Countdown --> Waiting : players drop below 2
  Countdown --> Racing : countdown ends
  Racing --> Finished : all finish or time limit
  Finished --> Waiting : rematch
  Waiting --> Closed : empty or expired
  Finished --> Closed : empty or expired
  Closed --> [*]
```
| State | Join | Typing | Leave |
| --- | --- | --- | --- |
| Waiting | Yes (max 5) | No | Removed |
| Countdown | No | No | Removed |
| Racing | Reconnect only | Yes | Marked DNF after a grace period |
| Finished | No | No | Results kept |

A player finishes individually while the room stays Racing.

## 3. Solo game
```mermaid
stateDiagram-v2
  [*] --> Menu
  Menu --> Countdown : start
  Countdown --> Playing
  Playing --> Paused : Esc or tab hidden
  Paused --> Playing : resume
  Paused --> Menu : quit
  Playing --> Over : win or lose condition
  Over --> Menu : exit
  Over --> Countdown : play again
  Over --> Menu : exit
```

## 4. Auth and guest import
```mermaid
stateDiagram-v2
  [*] --> Checking
  Checking --> Guest : no login
  Checking --> SignedIn : valid login
  Guest --> Importing : sign in with local results
  Guest --> SignedIn : sign in, nothing local
  Importing --> SignedIn : imported or skipped
  SignedIn --> Guest : sign out or expired
```
If an import fails, keep the local results and offer it again. Imported results are always unverified.
