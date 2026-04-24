# ft_transcendence - User Guide

## Table of Contents
- [Quick Start](#quick-start)
- [How to Play](#how-to-play)
- [Tournament System](#tournament-system)
- [Friends System](#friends-system)
- [Admin Features](#admin-features)

---

## Quick Start

### First Time Setup

1. **Access the application**: https://localhost:4444
2. **Accept SSL certificate** (self-signed for development)
3. **Register or Login**:
   - Create new account with email/password
   - Or use OAuth (GitHub/Google)

### Quick Tournament Flow

1. **Home Page** → Click "Join Tournament"
2. **Enter Alias** → Choose your player name
3. **Wait for Bracket** → Tournament starts when enough players join
4. **Play Your Match** → Follow on-screen instructions
5. **View Results** → Check bracket and stats

---

## How to Play

### Local Multiplayer (Same Keyboard)

**Player 1 Controls**:
- `W` - Move paddle up
- `S` - Move paddle down

**Player 2 Controls**:
- `↑` (Arrow Up) - Move paddle up
- `↓` (Arrow Down) - Move paddle down

### Remote Multiplayer

1. Both players must be registered and logged in
2. Join the same tournament
3. When matched, both players connect to the game room
4. Use same controls as local multiplayer
5. Game synchronizes in real-time via WebSocket

### AI Opponent

1. Select "Play vs AI" from menu
2. Choose difficulty (if available)
3. AI refreshes every 1 second and anticipates ball movement
4. AI can win - it's designed to be challenging!

---

## Tournament System

### Creating a Tournament

**As Registered User**:
1. Go to Tournament page
2. Click "Create Tournament"
3. Set tournament name and max participants
4. Tournament appears in list

**As Anonymous User**:
- Join existing tournaments only
- Cannot create tournaments

### Joining a Tournament

1. **Browse Tournaments**: View list of open tournaments
2. **Enter Alias**: Choose your display name for this tournament
3. **Wait for Start**: Tournament begins when minimum players join
4. **Check Bracket**: View your position and upcoming matches

### Tournament Flow

```
Open → Waiting for Players → In Progress → Completed
```

**Open**: Accepting new participants
**In Progress**: Matches being played
**Completed**: Winner determined, results available

### Match Announcements

When it's your turn:
1. **Notification appears**: "Your match is ready!"
2. **Match Details**: Shows opponent and match number
3. **Start Game**: Click to enter game room
4. **Play**: Complete your match
5. **Results**: Automatic bracket update

### Bracket System

- **Single Elimination**: Lose once, you're out
- **Automatic Seeding**: Random or based on registration order
- **Real-time Updates**: Bracket updates as matches complete
- **Winner Advances**: Winning player moves to next round

---

## Friends System

### Adding Friends

1. **Search Users**: Find by display name
2. **Send Request**: Click "Add Friend"
3. **Wait for Accept**: Friend receives notification
4. **Status**: See online/offline status

### Friend Features

- **Online Status**: Green dot = online, Gray = offline
- **View Profile**: Click friend to see their stats
- **Challenge**: Invite to friendly match
- **Chat**: Send direct messages
- **Remove**: Unfriend if needed

### Friend Requests

**Receiving Requests**:
- Notification appears
- Accept or Decline
- View requester's profile

**Managing Friends**:
- Friends list in profile
- Sort by online status
- Quick access to profiles

---

## Admin Features

### Admin Login

**Default Credentials** (change in production!):
- Email: `admin@pong.com`
- Password: `admin123`

### Admin Capabilities

**User Management**:
- View all users
- Activate/deactivate accounts
- View user statistics
- Monitor online users

**Tournament Management**:
- Delete ANY tournament (even in progress)
- View all tournament details
- Monitor active matches
- Access tournament logs

**System Monitoring**:
- View system health
- Check service status
- Access logs
- Monitor performance

### Admin Panel

Access: https://localhost:4444/admin

**Features**:
- User list with search
- Tournament overview
- System statistics
- Quick actions

---

## Profile & Statistics

### Your Profile

**View Your Stats**:
- Total matches played
- Win/Loss record
- Tournament participation
- Current win streak
- Average match duration

**Match History**:
- List of all matches
- Opponent names
- Scores and results
- Date and time
- Tournament context

**Customize Profile**:
- Upload avatar
- Change display name
- Update bio
- Privacy settings

### Viewing Other Profiles

1. Click on any username
2. View their public stats
3. See match history
4. Add as friend
5. Challenge to match

---

## Game Modes

### 1. Tournament Match
- Part of tournament bracket
- Counts toward tournament standings
- Winner advances
- Loser eliminated

### 2. Friendly Match
- Practice with friends
- No tournament impact
- Still counts in stats
- Can rematch

### 3. AI Match
- Practice against computer
- Adjustable difficulty
- Counts in stats
- Good for training

### 4. Local Match
- Two players, one keyboard
- Quick casual play
- No registration needed
- Instant start

---

## Tips & Tricks

### For Players

1. **Practice with AI**: Get comfortable with controls
2. **Watch Timing**: Ball speed increases over time
3. **Positioning**: Stay centered for better reaction
4. **Anticipate**: Predict ball trajectory
5. **Stay Calm**: Don't panic on fast balls

### For Tournament Organizers

1. **Set Clear Rules**: Communicate expectations
2. **Monitor Progress**: Keep track of matches
3. **Handle No-Shows**: Have backup plan
4. **Celebrate Winners**: Acknowledge achievements
5. **Gather Feedback**: Improve future tournaments

### For Admins

1. **Regular Backups**: Protect user data
2. **Monitor Logs**: Watch for issues
3. **Update Secrets**: Change default passwords
4. **Check Performance**: Use Kibana dashboards
5. **User Support**: Respond to issues quickly

---

## Troubleshooting

### Can't Connect to Game

1. Check internet connection
2. Refresh browser
3. Clear browser cache
4. Try different browser
5. Check with admin

### Match Not Starting

1. Verify both players connected
2. Check WebSocket connection
3. Refresh and rejoin
4. Contact admin if persists

### Tournament Issues

1. **Can't Join**: Tournament may be full or started
2. **Wrong Bracket**: Refresh page
3. **Missing Match**: Check announcements
4. **Stuck Match**: Admin can reset

### Profile Problems

1. **Avatar Not Uploading**: Check file size (<5MB)
2. **Stats Not Updating**: Refresh page
3. **Can't Edit**: Verify logged in
4. **Missing History**: Check date filters

---

## Keyboard Shortcuts

### Global
- `Esc` - Close modals/dialogs
- `F5` - Refresh page
- `Ctrl+R` - Reload

### In Game
- `P` - Pause (if available)
- `Esc` - Exit game (forfeit)
- `Space` - Ready up

### Navigation
- Browser Back/Forward buttons work
- Bookmarks supported
- Direct URL access enabled

---

## Best Practices

### Account Security

- Use strong passwords
- Don't share credentials
- Log out on shared computers
- Enable 2FA if available
- Report suspicious activity

### Fair Play

- No cheating or exploits
- Respect opponents
- Complete your matches
- Don't abandon tournaments
- Report bugs responsibly

### Community Guidelines

- Be respectful
- No harassment
- Keep chat appropriate
- Help new players
- Have fun!

---

## Support

### Getting Help

1. **Check Logs**: Admin can view system logs
2. **Kibana**: http://localhost:5601 for detailed logs
3. **Health Check**: https://localhost:4444/api/health
4. **Documentation**: Review this guide

### Reporting Issues

Include:
- What you were doing
- What happened
- Expected behavior
- Browser and OS
- Screenshots if possible

---

## Advanced Features

### WebSocket Connection

- Real-time game synchronization
- Automatic reconnection
- Lag compensation
- Connection quality indicator

### OAuth Integration

**GitHub Login**:
1. Click "Login with GitHub"
2. Authorize application
3. Automatic account creation
4. Profile sync

**Google Login**:
1. Click "Login with Google"
2. Select account
3. Grant permissions
4. Instant access

### API Access

For developers:
- REST API available
- JWT authentication required
- Rate limiting applied
- Documentation at `/api/docs`

---

## Glossary

**Alias**: Temporary name used in tournaments
**Bracket**: Tournament structure showing matches
**Matchmaking**: System that pairs players
**Seed**: Player's position in bracket
**Elimination**: Losing player exits tournament
**Round**: Stage of tournament (quarterfinals, semifinals, etc.)
**WSS**: Secure WebSocket connection
**JWT**: JSON Web Token for authentication
**OAuth**: Third-party login system

---

*Last Updated: December 10, 2025*
*For technical documentation, see README.md*

