/* global mobx */
sap.ui.define([
    "sap/ui/base/ManagedObject",
    "sg/gov/jtc/JTC-InvoiceApp/model/formatter",
    "sap/ui/model/json/JSONModel",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvMaintainService",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sg/gov/jtc/JTC-InvoiceApp/libs/mobxModel/MobxModel"
], function (ManagedObject, formatter, JSONModel, InvMaintenanceService, Filter, FilterOperator, MobxModel) {
    "use strict";

    return ManagedObject.extend("sg.gov.jtc.JTC-InvoiceApp.controller.CoveringOfficerSearch", {
        formatter: formatter,

        constructor: function () {
            debugger
            this.searchState = mobx.observable({
                searchTerm: "",
                ResultsTableBusy: false,
                CoveringOfficerAll: [],
                get SearchCoveringOfficer() {
                    const regex = RegExp(this.searchTerm, "i");
                    return this.CoveringOfficerAll.filter(coveringOfficer => {
                        return regex.test(coveringOfficer.covOffId) || regex.test(coveringOfficer.covOffName);
                    });
                }
            });
            this._oSearchModel = new MobxModel(this.searchState);

            this._InvMaintainService = new InvMaintenanceService();
        },

        exit: function () {
            debugger
            delete this._oSearchModel;
            this._CoveringOfficerDialog.destroy();
            delete this._CoveringOfficerDialog;
            delete this._InvMaintainService;
            delete this._coveringOfficerSearchPromise;
            delete this.initialSearchValue;
        },

        open: function (oView, oCover) {
            //swami 12.09.2020 - refresh purpose
            this.searchState.CoveringOfficerAll.clear();

            return new Promise((resolve, reject) => {
                this._oView = oView;
                const oController = oView.getController();
                if (!this._CoveringOfficerDialog) {
                    this._CoveringOfficerDialog = sap.ui.xmlfragment("sg.gov.jtc.JTC-InvoiceApp.view.CoveringOfficerSearch",
                        this);
                    oView.addDependent(this._CoveringOfficerDialog);
                    jQuery.sap.syncStyleClass(oView.getController().getOwnerComponent().getContentDensityClass(),
                        oView, this._CoveringOfficerDialog);
                    oController.setDialogButtonType(this._CoveringOfficerDialog._getCancelButton());
                    this._CoveringOfficerDialog.setModel(this._oSearchModel, "psearch"); //.bindElement("/");
                }
                //{SAP-17109 - Only show eligible covering officer                
                if (oCover == "VO") {
                    var array = this._oView.oController.appState.aux.verifyingOfficers;
                }
                else { //AA
                    var array = this._oView.oController.appState.aux.approvingAuthorities;
                }
                var anotherOne = oController.appState.invDoc.coveringOfficer;
                var filteredArray = anotherOne.filter(function (anotherOne_el) {
                    return array.filter(function (array_el) {
                        if (oCover == "VO") {
                            return anotherOne_el.covOffId == array_el.VOUserID;
                        }
                        else {
                            return anotherOne_el.covOffId == array_el.AAUserID;
                        }
                    }).length != 0
                });
                oController.appState.invDoc.coveringOfficer = [];
                oController.appState.invDoc.coveringOfficer = filteredArray;
                //}SAP-17109

                this.searchState.CoveringOfficerAll.replace(oController.appState.invDoc.coveringOfficer);
                this._CoveringOfficerDialog.open();
                this._resolve = resolve;
            });
        },

        _handleSearch: function (oEvent) {
            debugger
            this.searchState.searchTerm = oEvent.getParameter("value");
        },

        _handleClose: function (oEvent) {
            debugger
            const oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                const oCoveringOfficer = mobx.toJS(oSelectedItem.getBindingContext("psearch").getObject());
                this._resolve(oCoveringOfficer);
            }
        },
        //{ITS-62536
        _handleCancel: function (oEvent) {
            debugger
        }
        //}ITS-62536
    });
});