using com.cy.poa as poa from '../db/purchaseOrder';

service MyPurchaseOA {

    entity Departments      as projection on poa.Departments;
    entity PurchaseRequests as projection on poa.PurchaseRequests;
    entity Vendors as projection on poa.Vendors;

    function triggerWorkflow() returns String ; 

}
