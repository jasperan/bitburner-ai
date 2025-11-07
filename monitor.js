/** @param {NS} ns */
export async function main(ns) {
  // Function to get all servers recursively (limit depth to avoid infinite)
  function getAllServers(host = "home", depth = 0, maxDepth = 10) {
    if (depth > maxDepth) return [];
    const servers = new Set([host]);
    const neighbors = ns.scan(host);
    for (const neighbor of neighbors) {
      servers.add(neighbor);
      const sub = getAllServers(neighbor, depth + 1, maxDepth);
      for (const s of sub) servers.add(s);
    }
    return Array.from(servers);
  }
  
  while (true) {
    ns.clearLog();
    let statuses = new Map();
    
    // Get all servers
    const allServers = getAllServers();
    
    // For each rooted server with deployer.js
    for (const server of allServers) {
      if (ns.hasRootAccess(server) && ns.ls(server, "deployer.js").length > 0) {
        const logs = ns.getScriptLogs("deployer.js", server);
        const lines = logs.split('\n');
        let lastStatus = null;
        for (const line of lines.reverse()) { // Start from end
          if (line.startsWith("STATUS: ")) {
            try {
              const jsonStr = line.substring(8);
              lastStatus = JSON.parse(jsonStr);
              break;
            } catch (e) {
              continue;
            }
          }
        }
        if (lastStatus) {
          const {server: target, security, minSecurity, money, maxMoney, actions, deployed} = lastStatus;
          statuses.set(target, {
            target,
            security,
            minSecurity,
            money,
            maxMoney,
            actions,
            deployed
          });
        } else {
          // Fallback to direct stats if no log
          const security = ns.getServerSecurityLevel(server);
          const minSecurity = ns.getServerMinSecurityLevel(server);
          const money = ns.getServerMoneyAvailable(server);
          const maxMoney = ns.getServerMaxMoney(server);
          statuses.set(server, {
            target: server,
            security,
            minSecurity,
            money,
            maxMoney,
            actions: {hack: "N/A", grow: "N/A", weaken: "N/A"},
            deployed: "N/A"
          });
        }
      }
    }
    
    // Print header
    ns.print("Server\\tSec (cur/min)\\tMoney (cur/max %)\\tActions (H/G/W)\\tDeployed");
    
    // Print statuses
    for (let [target, status] of statuses) {
      let secStr = `${status.security.toFixed(2)} / ${status.minSecurity.toFixed(2)}`;
      let moneyPct = ((status.money / status.maxMoney) * 100).toFixed(1);
      let moneyStr = `${ns.formatNumber(status.money, "0.0a")} / ${ns.formatNumber(status.maxMoney, "0.0a")} (${moneyPct}%)`;
      let actionsStr = status.actions.hack !== "N/A" ? 
        `${status.actions.hack} / ${status.actions.grow} / ${status.actions.weaken}` : "N/A / N/A / N/A";
      let deployedStr = status.deployed !== "N/A" ? status.deployed : "N/A";
      
      ns.print(`${target}\\t${secStr}\\t${moneyStr}\\t${actionsStr}\\t${deployedStr}`);
    }
    
    if (statuses.size === 0) {
      ns.print("No deployed servers found. Run automator.js to deploy.");
    }
    
    await ns.sleep(5000); // Update every 5 seconds
  }
}
