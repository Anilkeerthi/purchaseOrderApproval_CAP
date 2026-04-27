namespace com.cy.poa;
using { managed } from '@sap/cds/common';


entity Departments : managed {
    key ID          : UUID;
        name        : String(100);
        totalBudget : Decimal(15, 2);
        usedBudget  : Decimal(15, 2);
}

entity PurchaseRequests : managed {

    key ID              : UUID;

        // Requester Details
        requesterName   : String(100);
        employeeId      : String(50);
        email           : String(100);

        // Department Association
        department      : Association to Departments;

        // Item Details
        category        : String(100);
        itemDescription : String(500);
        quantity        : Integer;
        unitPrice       : Decimal(15, 2);
        totalAmount     : Decimal(15, 2);

        // Vendor Details
        vendorName      : String(100);
        vendorContact   : String(100);

        // Business
        justification   : String(1000);
        urgency         : String(20);

        // System Fields
        overBudget      : Boolean;
        status          : String(30) default 'Pending';


}

entity Vendors : managed {
    key ID         : UUID;
        name       : String(100);
        contact    : String(20);
        isVendorApproved : Boolean;
}
