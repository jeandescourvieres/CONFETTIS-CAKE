// Débloque l'appli quand elle reste coincée sur le splash : le téléphone garde
// une connexion morte vers un ancien Metro (ex: après un restart de `npm start`
// côté PC). Force-stop + reverse + relance suffit à la reconnecter.
const { execSync } = require('child_process');

const PACKAGE = 'com.confettiscake.app';

function run(cmd) {
  try {
    console.log('> ' + cmd);
    execSync(cmd, { stdio: 'inherit' });
  } catch {
    // ignoré — utile si le device n'est pas branché ou déjà dans l'état voulu
  }
}

run(`adb shell am force-stop ${PACKAGE}`);
run('adb reverse tcp:8081 tcp:8081');
run(`adb shell am start -n ${PACKAGE}/.MainActivity`);
console.log('Fait — vérifie le téléphone.');
