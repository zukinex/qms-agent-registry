// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// QMS Agent Registry escrow (testnet).
/// Users deposit QMS into this contract under their own address.
/// The operator can only release up to the per-call price (0.2 QMS)
/// per agent call, with a daily cap. Users can withdraw their
/// remaining balance at any time. The operator never holds user keys.
contract RegistryEscrow {
    address public operator;
    uint256 public constant MIN_DEPOSIT = 1 ether;      // 1 QMS
    uint256 public constant MAX_PER_CALL = 0.2 ether;   // 0.2 QMS
    uint256 public constant MAX_PER_DAY = 5 ether;      // 5 QMS / day / user
    mapping(address => uint256) public balances;
    mapping(address => uint256) public spentToday;
    mapping(address => uint256) public spendDay;
    bool private locked;

    event Deposited(address indexed user, uint256 amount);
    event Spent(address indexed user, address indexed to, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    modifier onlyOperator() { require(msg.sender == operator, "only operator"); _; }
    modifier nonReentrant() { require(!locked, "reentrant"); locked = true; _; locked = false; }

    constructor(address _operator) { operator = _operator; }

    function deposit() external payable {
        require(msg.value >= MIN_DEPOSIT, "minimum deposit is 1 QMS");
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function spend(address user, address to, uint256 amount) external onlyOperator nonReentrant {
        require(amount > 0 && amount <= MAX_PER_CALL, "amount above per-call cap");
        require(balances[user] >= amount, "insufficient escrow balance");
        uint256 today = block.timestamp / 1 days;
        if (spendDay[user] != today) { spendDay[user] = today; spentToday[user] = 0; }
        require(spentToday[user] + amount <= MAX_PER_DAY, "daily cap reached");
        spentToday[user] += amount;
        balances[user] -= amount;
        (bool ok, ) = to.call{value: amount}("");
        require(ok, "transfer failed");
        emit Spent(user, to, amount);
    }

    function withdraw(uint256 amount) external nonReentrant {
        require(amount > 0 && balances[msg.sender] >= amount, "insufficient escrow balance");
        balances[msg.sender] -= amount;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");
        emit Withdrawn(msg.sender, amount);
    }
}
