"""Execute the SDK-generated transaction with real SAS bytecode in a disposable bank."""
import base64
import json
import sys

from solders.litesvm import LiteSVM
from solders.pubkey import Pubkey
from solders.transaction import VersionedTransaction
from solders.transaction_metadata import FailedTransactionMetadata

data = json.load(sys.stdin)
vm = LiteSVM().with_blockhash_check(False)
vm.add_program(Pubkey.from_string(data["program"]), base64.b64decode(data["elf"]))
vm.airdrop(Pubkey.from_string(data["payer"]), 1_000_000_000)
result = vm.send_transaction(VersionedTransaction.from_bytes(base64.b64decode(data["tx"])))
if isinstance(result, FailedTransactionMetadata):
    raise RuntimeError(result.to_json())
accounts = []
for key in data["addresses"]:
    account = vm.get_account(Pubkey.from_string(key))
    accounts.append({"address": key, "owner": str(account.owner), "bytes": base64.b64encode(account.data).decode()})
print(json.dumps(accounts))
