/**
 * World Cup Prediction Game — FORM BUILDER (Google Apps Script)
 * -----------------------------------------------------------------
 * Creates the prediction Google Form + its linked responses spreadsheet.
 *
 * RUN IT:
 *   1. drive.google.com -> New -> More -> Google Apps Script
 *   2. Paste this file, replacing the default code.
 *   3. Run createWorldCupForm(), approve permissions.
 *   4. View -> Logs: copy the form link and the responses-sheet link.
 *
 * Question order MATCHES the scoring script:
 *   Email (compulsory) -> Name -> Champion -> 12 groups (1st & 2nd) -> Tiebreaker
 *
 * NOTE: update the GROUPS object below if the tournament draw changes.
 */
function createWorldCupForm() {
  var groups = {
    A: ['🇲🇽 Mexico','🇿🇦 South Africa','🇰🇷 South Korea','🇨🇿 Czechia'],
    B: ['🇨🇦 Canada','🇧🇦 Bosnia and Herzegovina','🇶🇦 Qatar','🇨🇭 Switzerland'],
    C: ['🇧🇷 Brazil','🇲🇦 Morocco','🇭🇹 Haiti','🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland'],
    D: ['🇺🇸 United States','🇵🇾 Paraguay','🇦🇺 Australia','🇹🇷 Türkiye'],
    E: ['🇩🇪 Germany','🇨🇼 Curaçao','🇨🇮 Ivory Coast','🇪🇨 Ecuador'],
    F: ['🇳🇱 Netherlands','🇯🇵 Japan','🇸🇪 Sweden','🇹🇳 Tunisia'],
    G: ['🇧🇪 Belgium','🇪🇬 Egypt','🇮🇷 Iran','🇳🇿 New Zealand'],
    H: ['🇪🇸 Spain','🇨🇻 Cape Verde','🇸🇦 Saudi Arabia','🇺🇾 Uruguay'],
    I: ['🇫🇷 France','🇸🇳 Senegal','🇮🇶 Iraq','🇳🇴 Norway'],
    J: ['🇦🇷 Argentina','🇩🇿 Algeria','🇦🇹 Austria','🇯🇴 Jordan'],
    K: ['🇵🇹 Portugal','🇨🇩 DR Congo','🇺🇿 Uzbekistan','🇨🇴 Colombia'],
    L: ['🏴󠁧󠁢󠁥󠁮󠁧󠁿 England','🇭🇷 Croatia','🇬🇭 Ghana','🇵🇦 Panama']
  };
  var allTeams = [];
  Object.keys(groups).forEach(function(g){ groups[g].forEach(function(t){ allTeams.push(t); }); });
  var teamsInline = allTeams.join(', ');

  var form = FormApp.create('World Cup Prediction Game 🌍⚽');
  form.setTitle('World Cup Prediction Game 🌍⚽')
      .setDescription(
        '☀️⚽ Predict the World Cup!\n\n'
        + 'Biggest one ever: 104 games, 48 countries, 16 host cities, five weeks of football, '
        + 'one trophy. 🏆\n\n'
        + 'Make your predictions below — about 5 minutes. Back your home country, your heritage, '
        + 'your gut, or your predictive model!\n\n'
        + 'The 48 countries in the running:\n' + teamsInline + '\n\n'
        + '⏰ Picks lock at kickoff — choose wisely!'
      )
      .setCollectEmail(true)
      .setLimitOneResponsePerUser(true)
      .setAllowResponseEdits(false)
      .setProgressBar(true);

  form.addTextItem().setTitle('🙋 Your name').setRequired(true);
  form.addListItem()
      .setTitle('🏆 First, the big one — who lifts the trophy?')
      .setHelpText('Your champion scores the most points, paid in stages as they advance.')
      .setChoiceValues(allTeams).setRequired(true);

  Object.keys(groups).forEach(function(g){
    form.addListItem().setTitle('Group '+g+' — who finishes 1st? 🥇').setChoiceValues(groups[g]).setRequired(true);
    form.addListItem().setTitle('Group '+g+' — who finishes 2nd? 🥈').setChoiceValues(groups[g]).setRequired(true);
  });

  var tb = form.addTextItem()
      .setTitle('🎯 Tiebreaker: total goals in the FINAL (both teams combined)?')
      .setHelpText('Whole number only. Used only if players tie on points.')
      .setRequired(true);
  tb.setValidation(FormApp.createTextValidation().setHelpText('Please enter a whole number.').requireNumber().build());

  form.addSectionHeaderItem()
      .setTitle('A note before you go 💛')
      .setHelpText(
        'This is a fun, voluntary, no-money game. That said, gambling addiction is real and serious. '
        + 'If you or someone you know is struggling, please reach out to a local support service. '
        + '(Organizers: replace this text with a helpline for your region before sending.)'
      );

  var ss = SpreadsheetApp.create('World Cup Prediction Game — Responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  Logger.log('FORM (edit):     ' + form.getEditUrl());
  Logger.log('FORM (share):    ' + form.getPublishedUrl());
  Logger.log('RESPONSES sheet: ' + ss.getUrl());
}
