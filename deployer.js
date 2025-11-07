/** @param {NS} ns */
export async function main(ns) {
  const server = ns.getHostname();
  if (!ns.hasRootAccess(server)) {
    // Attempt to root self (unlikely needed)
    const requiredPorts = ns.getServerNumPortsRequired(server);
    let portsOpened = 0;
    const openers = [
      () => ns.brutessh(server), "BruteSSH.exe",
      () => ns.ftpcrack(server), "FTPCrack.exe",
      () => ns.relaysmtp(server), "relaySMTP.exe",
      () => ns.httpworm(server), "HTTPWorm.exe",
      () => ns.sqlinject(server), "SQLInject.exe"
    ];
    for (let i = 0; i < openers.length; i += 2) {
      const func = openers[i];
      const exe = openers[i+1];
      if (ns.fileExists(exe, "home") && portsOpened < requiredPorts) {
        func();
        portsOpened++;
      }
    }
    if (portsOpened >= requiredPorts) {
      ns.nuke(server);
    }
    if (!ns.hasRootAccess(server)) {
      ns.tprint(`Cannot root self on ${server}`);
      return;
    }
  }
  
  // Self-hack loop
  let hackCount = 0, growCount = 0, weakenCount = 0;
  let reportCounter = 0;
  let deployedCount = 0;
  while (true) {
    const security = ns.getServerSecurityLevel(server);
    const minSecurity = ns.getServerMinSecurityLevel(server);
    const money = ns.getServerMoneyAvailable(server);
    const maxMoney = ns.getServerMaxMoney(server);
    
    if (security > minSecurity + 5) {
      await ns.weaken(server);
      weakenCount++;
    } else if (money < maxMoney * 0.75) {
      await ns.grow(server);
      growCount++;
    } else {
      await ns.hack(server);
      hackCount++;
    }
    
    reportCounter++;
    if (reportCounter % 10 === 0) {
      ns.print(`STATUS: ${JSON.stringify({server, security, minSecurity, money, maxMoney, actions: {hack: hackCount, grow: growCount, weaken: weakenCount}, deployed: deployedCount})}`);
    }
    
    // Propagation to neighbors (every 20 actions to avoid spam)
    if (reportCounter % 20 === 0) {
      const neighbors = ns.scan(server).filter(n => n !== "home");
      for (const neighbor of neighbors) {
        if (ns.hasRootAccess(neighbor) && ns.ls(neighbor, "deployer.js").length === 0) {
          // Deploy
          ns.scp("deployer.js", "home", neighbor);
          const scriptRam = ns.getScriptRam("deployer.js", neighbor);
          const maxThreads = Math.floor((ns.getServerMaxRam(neighbor) - ns.getServerUsedRam(neighbor)) / scriptRam);
          if (maxThreads > 0) {
            ns.exec("deployer.js", neighbor, maxThreads);
            deployedCount++;
            ns.print(`Deployed to ${neighbor} with ${maxThreads} threads`);
          }
        }
      }
    }
  }
}
