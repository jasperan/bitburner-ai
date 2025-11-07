/** @param {NS} ns */
export async function main(ns) {
  const targets = ns.scan("home").filter(hostname => hostname !== "home");
  ns.tprint(`Found ${targets.length} potential targets.`);

  // Check if deployer.js exists on home
  if (!ns.fileExists("deployer.js", "home")) {
    ns.tprint("ERROR: deployer.js not found on home. Copy it to home first using nano or scp.");
    return;
  }

  const portOpeners = [
    { func: () => ns.brutessh, exe: "BruteSSH.exe" },
    { func: () => ns.ftpcrack, exe: "FTPCrack.exe" },
    { func: () => ns.relaysmtp, exe: "relaySMTP.exe" },
    { func: () => ns.httpworm, exe: "HTTPWorm.exe" },
    { func: () => ns.sqlinject, exe: "SQLInject.exe" }
  ];

  let availableExes = 0;
  for (const opener of portOpeners) {
    if (ns.fileExists(opener.exe, "home")) availableExes++;
  }
  ns.tprint(`Available port openers: ${availableExes}/5`);

  for (const target of targets) {
    ns.tprint(`Processing ${target} (hacking level required: ${ns.getServerRequiredHackingLevel(target)}, your level: ${ns.getHackingLevel()})`);
    
    // Root if needed
    if (!ns.hasRootAccess(target)) {
      const requiredPorts = ns.getServerNumPortsRequired(target);
      ns.tprint(`  Required ports for ${target}: ${requiredPorts}`);
      if (requiredPorts > availableExes) {
        ns.tprint(`  Skipping ${target} - need ${requiredPorts} ports, have ${availableExes} exes`);
        continue;
      }
      let portsOpened = 0;
      const openers = [
        { func: () => ns.brutessh(target), exe: "BruteSSH.exe" },
        { func: () => ns.ftpcrack(target), exe: "FTPCrack.exe" },
        { func: () => ns.relaysmtp(target), exe: "relaySMTP.exe" },
        { func: () => ns.httpworm(target), exe: "HTTPWorm.exe" },
        { func: () => ns.sqlinject(target), exe: "SQLInject.exe" }
      ];
      
      for (const opener of openers) {
        if (ns.fileExists(opener.exe, "home") && portsOpened < requiredPorts) {
          opener.func();
          portsOpened++;
          ns.print(`  Opened port with ${opener.exe} on ${target}`);
        }
      }
      
      if (portsOpened >= requiredPorts) {
        ns.nuke(target);
      }
      if (!ns.hasRootAccess(target)) {
        ns.tprint(`  Failed to root ${target} - final ports: ${portsOpened}/${requiredPorts}, hacking level ok?`);
        continue;
      }
      ns.tprint(`  Gained root on ${target}`);
    } else {
      ns.tprint(`  Already rooted on ${target}`);
    }
    
    // Deploy if not already
    if (ns.ls(target, "deployer.js").length === 0) {
      const scpSuccess = ns.scp("deployer.js", target);
      if (!scpSuccess) {
        ns.tprint(`  SCP failed for deployer.js to ${target} - confirm root access and file on home`);
        continue;
      }
      if (!ns.fileExists("deployer.js", target)) {
        ns.tprint(`  File not found after scp to ${target}`);
        continue;
      }
      const scriptRam = ns.getScriptRam("deployer.js", target);
      if (scriptRam <= 0) {
        ns.tprint(`  Invalid script RAM for deployer.js on ${target} (${scriptRam})`);
        continue;
      }
      const availableRam = ns.getServerMaxRam(target) - ns.getServerUsedRam(target);
      const threads = Math.floor(availableRam / scriptRam);
      if (threads > 0) {
        ns.exec("deployer.js", target, threads);
        ns.tprint(`  Deployed deployer.js to ${target} with ${threads} threads`);
      } else {
        ns.tprint(`  Insufficient RAM on ${target} to deploy (available: ${availableRam}, script: ${scriptRam}, threads: ${threads})`);
      }
    } else {
      ns.tprint(`  deployer.js already on ${target}`);
    }
  }
  
  ns.tprint("Deployment complete. Check logs for deployed servers.");
}
