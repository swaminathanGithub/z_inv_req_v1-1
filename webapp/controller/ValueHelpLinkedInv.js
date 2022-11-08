/* global _ */
/* global mobx */
sap.ui.define([
    "sap/ui/base/ManagedObject",
    "sg/gov/jtc/JTC-InvoiceApp/libs/mobxModel/MobxModel",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvMaintainService"
], function(ManagedObject, MobxModel,InvMaintainService) {
    "use strict";

    return ManagedObject.extend("sg.gov.jtc.JTC-InvoiceApp.controller.ValueHelpLinkedInv", {

        constructor: function() {
            this._InvMaintainService = new InvMaintainService();
            this._setupObservable();
        },
        /*exit: function() {
            delete this._InvCommonService;
            delete this._resolve;
            delete this._reject;
            this._valueHelpDialogLinkedInv.destroy();
            delete this._valueHelpDialogLinkedInv;
            delete this.linkedInvSearchState;
        },*/
        open: function(oView, sVendorID, sPurchasingGroup) {
            const oController = oView.getController();

            // create value help dialog
            if (!this._valueHelpDialogLinkedInv) {
                this._valueHelpDialogLinkedInv = sap.ui.xmlfragment(
                    "sg.gov.jtc.JTC-InvoiceApp.view.ValueHelpLinkedInv",
                    this
                );
                this._valueHelpDialogLinkedInv.setModel(this.linkedInvSearchModel, "linkedInvSearch");
                this._valueHelpDialogLinkedInv.addStyleClass(oController.contentDensityClass);
                oController.setDialogButtonType(this._valueHelpDialogLinkedInv._getCancelButton());
                oView.addDependent(this._valueHelpDialogLinkedInv);
            }
            this.linkedInvSearchState.setLinkedInv([]);
            this.linkedInvSearchState.setSearchTerm("");
            this._valueHelpDialogLinkedInv.setBusy(true);
            this._valueHelpDialogLinkedInv.open("");
            // Read value help from backend
            this._InvMaintainService.retrieveAdditionalCreditNotes(sVendorID, sPurchasingGroup, "INV") //, "CN"
                .then(results => {
                    const aLinkedInv = results.map((obj) => {
                        return _.omit(obj, ["__metadata"]);
                    });
                    this.linkedInvSearchState.setLinkedInv(aLinkedInv);
                    this._valueHelpDialogLinkedInv.setBusy(false);
                })
                .catch(() => {
                    this._valueHelpDialogLinkedInv.setBusy(false);
                });
            return new Promise((resolve, reject) => {
                this._resolve = resolve;
                this._reject = reject;
            });
        },
        handleSearchLinkedInv: function(oEvent) {
            const sValue = oEvent.getParameter("value");
            this.linkedInvSearchState.setSearchTerm(sValue);
        },

        handleCloseLinkedInvVH: function(oEvent) {
            const oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                const sPathSelected = oSelectedItem.getBindingContext("linkedInvSearch").getPath();
                const sLinkedInvSelected = this.linkedInvSearchModel.getProperty(sPathSelected).InvoiceReference;
                this._resolve(sLinkedInvSelected);
            }
        },

        _setupObservable: function() {
            const linkedInvSearchState = mobx.observable({
                linkedInv: [],
                searchTerm: "",
                get linkedInvFiltered() {
                    if (!this.searchTerm) {
                        return this.linkedInv;
                    }
                    const sSearchRegEx = new RegExp(this.searchTerm, "i");
                    const aLinkedInv = this.linkedInv.toJS();
                    return aLinkedInv.filter((oLinkedInv) => {
                        const aValues = _.values(oLinkedInv);
                        const bTermFound = _.some(aValues, (value) => {
                            return (value.match(sSearchRegEx) || []).length > 0;
                        });
                        return bTermFound;
                    });
                }
            });
            linkedInvSearchState.setLinkedInv = mobx.action("setLinkedInv", function(aLinkedInv) {
                const aLinkedInvObservables = aLinkedInv.map(function(obj) {
                    const obx = mobx.observable(obj);
                    return obx;
                });
                this.linkedInv.replace(aLinkedInvObservables);
            });
            linkedInvSearchState.setSearchTerm = mobx.action("setSearchTerm", function(sTerm) {
                this.searchTerm = sTerm;
            });

            this.linkedInvSearchModel = new MobxModel(linkedInvSearchState);
            this.linkedInvSearchState = linkedInvSearchState;
        }
    });
});